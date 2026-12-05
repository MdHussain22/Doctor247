import { Router } from 'express';
import { prisma } from '../db.js';
import { ensureUpcomingSlots } from '../services/availability.js';

// PUBLIC routes. A doctor is only ever listed here after an admin has set status = APPROVED.
const r = Router();

const card = (d) => ({
  nextAvailableAt: d.slots?.[0]?.startsAt ?? null,
  id: d.id,
  name: d.user.name,
  specialty: d.specialty,
  qualification: d.qualification,
  registrationNo: d.registrationNo,
  experienceYears: d.experienceYears,
  languages: d.languages,
  bio: d.bio,
  profileImage: d.profileImage,
  fee: d.fee,
});

r.get('/', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  const specialty = String(req.query.specialty || '').trim().slice(0, 120);
  const fee = Number(req.query.maxFee);
  const maxFee = Number.isFinite(fee) && fee >= 1 ? Math.min(Math.floor(fee), 2147483647) : 0;
  const now = new Date();
  const list = await prisma.doctor.findMany({
    where: {
      status: 'APPROVED',
      user: { active: true },
      ...(specialty ? { specialty: { equals: specialty, mode: 'insensitive' } } : {}),
      ...(maxFee ? { fee: { lte: maxFee } } : {}),
      ...(q
        ? {
            OR: [
              { user: { name: { contains: q, mode: 'insensitive' } } },
              { specialty: { contains: q, mode: 'insensitive' } },
              { qualification: { contains: q, mode: 'insensitive' } },
              { languages: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: { user: { select: { name: true } }, slots: { where: { startsAt: { gt: now }, OR: [{ status: 'FREE' }, { status: 'HELD', heldUntil: { lt: now } }] }, orderBy: { startsAt: 'asc' }, take: 1, select: { startsAt: true } } },
    orderBy: [{ experienceYears: 'desc' }, { id: 'asc' }],
  });
  res.json(list.map(card));
});

r.get('/specialties', async (req, res) => {
  const rows = await prisma.doctor.findMany({
    where: { status: 'APPROVED', user: { active: true } },
    distinct: ['specialty'],
    select: { specialty: true },
    orderBy: { specialty: 'asc' },
  });
  res.json(rows.map((x) => x.specialty));
});

r.get('/:id', async (req, res) => {
  const d = await prisma.doctor.findFirst({
    where: { id: req.params.id, status: 'APPROVED', user: { active: true } },
    include: { user: { select: { name: true } } },
  });
  if (!d) return res.status(404).json({ error: 'Doctor not found' });
  await ensureUpcomingSlots(prisma, d.id, d.weeklySchedule, d.slotDurationMinutes);
  const now = new Date();
  const slots = await prisma.slot.findMany({
    where: {
      doctorId: d.id,
      startsAt: { gt: now },
      OR: [{ status: 'FREE' }, { status: 'HELD', heldUntil: { lt: now } }],
    },
    orderBy: { startsAt: 'asc' },
    // Return the complete upcoming calendar; short consultations can exceed 60 slots.
    take: 1000,
    select: { id: true, startsAt: true },
  });
  res.json({ ...card(d), nextAvailableAt: slots[0]?.startsAt ?? null, slots });
});

export default r;
