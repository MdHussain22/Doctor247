import { randomUUID } from 'node:crypto';

export const ACCOUNT_ROLES = ['PATIENT', 'DOCTOR'];

export function appointmentScope(user) {
  return user.role === 'DOCTOR' ? { doctor: { userId: user.id } } : { patientId: user.id };
}

export function blockingAppointments(user) {
  return {
    ...appointmentScope(user),
    OR: [
      { status: { in: ['PENDING_PAYMENT', 'CONFIRMED', 'IN_PROGRESS'] } },
      { status: 'CANCELLED', payment: { status: 'PAID' } },
    ],
  };
}

// Serializable with booking creation: a concurrent booking or closure must retry,
// rather than leaving a new appointment attached to a closed account.
export async function closeAccount(prisma, user, verifiedHash) {
  if (!ACCOUNT_ROLES.includes(user.role)) return { error: 'Not allowed', status: 403 };
  return prisma.$transaction(async tx => {
    const current = await tx.user.findUnique({ where: { id: user.id }, select: { id: true, active: true, role: true, passwordHash: true } });
    if (!current?.active || current.role !== user.role || current.passwordHash !== verifiedHash) return { error: 'Please log in again', status: 401 };
    if (await tx.appointment.count({ where: blockingAppointments(user) })) {
      return { error: 'Complete or cancel active appointments and resolve pending payment issues before deleting your account.', status: 409 };
    }
    const history = await tx.appointment.count({ where: appointmentScope(user) });
    const tombstone = randomUUID();
    // Retain clinical attribution and payment history; remove access and contact data.
    await tx.user.update({
      where: { id: user.id },
      data: {
        active: false,
        email: tombstone + '@deleted.invalid',
        phone: null,
        passwordHash: '!closed:' + tombstone,
        ...(history ? {} : { name: 'Deleted account' }),
      },
    });
    if (user.role === 'DOCTOR') {
      const doctor = await tx.doctor.findUnique({ where: { userId: user.id }, select: { id: true } });
      if (doctor) {
        await tx.doctor.update({ where: { id: doctor.id }, data: {
          profileImage: null, bio: null, weeklySchedule: [], languages: '',
          ...(history ? {} : { registrationNo: 'closed-' + tombstone, qualification: '', specialty: '', experienceYears: 0, verifiedAt: null, verifiedById: null, rejectionReason: null }),
        } });
        await tx.slot.deleteMany({ where: { doctorId: doctor.id, appointments: { none: {} } } });
      }
    }
    await tx.auditLog.create({ data: { actorId: user.id, action: 'ACCOUNT_CLOSED', entity: 'User', entityId: user.id, meta: { role: user.role, retainedAppointmentHistory: history > 0 } } });
    return { ok: true };
  }, { isolationLevel: 'Serializable' });
}
