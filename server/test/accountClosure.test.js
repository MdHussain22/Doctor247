import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { closeAccount } from '../src/services/accountClosure.js';

const prisma = new PrismaClient();
const suffix = randomUUID();
const hash = 'test-password-hash';
const user = (role, name) => prisma.user.create({ data: { role, name, email: randomUUID() + '@example.invalid', phone: '+919876543210', passwordHash: hash } });

test('account closure preserves clinical history, blocks live bookings, and disables login', async () => {
  try {
    const patient = await user('PATIENT', 'Test Patient');
    const doctorUser = await user('DOCTOR', 'Test Doctor');
    const doctor = await prisma.doctor.create({ data: { userId: doctorUser.id, specialty: 'General', qualification: 'MBBS', registrationNo: suffix, fee: 500, status: 'APPROVED', bio: 'Test biography', profileImage: 'test photo', weeklySchedule: [] } });
    const slot = await prisma.slot.create({ data: { doctorId: doctor.id, startsAt: new Date(Date.now() + 3600000), status: 'BOOKED' } });
    const unused = await prisma.slot.create({ data: { doctorId: doctor.id, startsAt: new Date(Date.now() + 7200000) } });
    const appt = await prisma.appointment.create({ data: { patientId: patient.id, doctorId: doctor.id, slotId: slot.id, startsAt: slot.startsAt, fee: 500, status: 'CONFIRMED' } });
    await prisma.payment.create({ data: { appointmentId: appt.id, orderId: 'test-' + suffix, amount: 50000, status: 'PAID' } });
    await prisma.medicalRecord.create({ data: { appointmentId: appt.id, uploadedById: patient.id, type: 'REPORT', title: 'Test report', mimeType: 'application/pdf', fileName: 'test.pdf', fileData: 'test content' } });
    assert.equal((await closeAccount(prisma, patient, hash)).status, 409);
    assert.equal((await closeAccount(prisma, doctorUser, hash)).status, 409);
    assert.equal((await closeAccount(prisma, patient, 'wrong')).status, 401);
    assert.equal((await closeAccount(prisma, { ...patient, role: 'ADMIN' }, hash)).status, 403);
    await prisma.appointment.update({ where: { id: appt.id }, data: { status: 'COMPLETED' } });
    assert.equal((await closeAccount(prisma, doctorUser, hash)).ok, true);
    const closedDoctor = await prisma.doctor.findUnique({ where: { id: doctor.id }, include: { user: true } });
    assert.equal(closedDoctor.user.active, false);
    assert.equal(closedDoctor.user.phone, null);
    assert.notEqual(closedDoctor.user.email, doctorUser.email);
    assert.equal(closedDoctor.user.name, doctorUser.name);
    assert.equal(closedDoctor.registrationNo, suffix);
    assert.equal(closedDoctor.profileImage, null);
    assert.equal(closedDoctor.bio, null);
    assert.equal(await prisma.slot.findUnique({ where: { id: unused.id } }), null);
    assert.equal((await closeAccount(prisma, patient, hash)).ok, true);
    const closedPatient = await prisma.user.findUnique({ where: { id: patient.id } });
    assert.equal(closedPatient.active, false);
    assert.notEqual(closedPatient.passwordHash, hash);
    assert.notEqual(closedPatient.email, patient.email);
    assert.equal(await prisma.payment.count({ where: { appointmentId: appt.id } }), 1);
    assert.equal(await prisma.medicalRecord.count({ where: { appointmentId: appt.id } }), 1);
    assert.equal(await prisma.auditLog.count({ where: { action: 'ACCOUNT_CLOSED', actorId: { in: [patient.id, doctorUser.id] } } }), 2);
    assert.equal((await closeAccount(prisma, patient, hash)).status, 401);

    const fresh = await user('PATIENT', 'Unused Profile');
    assert.equal((await closeAccount(prisma, fresh, hash)).ok, true);
    assert.equal((await prisma.user.findUnique({ where: { id: fresh.id } })).name, 'Deleted account');
    // Reusing the old email creates a new identity; retained history stays with the closed ID.
    const replacement = await prisma.user.create({ data: { role: 'PATIENT', name: 'New Account', email: fresh.email, passwordHash: hash } });
    assert.notEqual(replacement.id, fresh.id);
  } finally {
    await prisma.$disconnect();
  }
});
