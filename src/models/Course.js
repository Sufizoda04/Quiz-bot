const prisma = require('../database/connection');

// Mavzuning qisqa belgisi: "Muqaddima", "3-hadis", "5-dars"...
function topicLabel(topic, course) {
  if (!topic) return '';
  if (topic.number === 0) return 'Muqaddima';
  return `${topic.number}-${(course && course.unitName) || 'mavzu'}`;
}

// ---------- Darsliklar ----------

async function listCourses({ onlyActive = false } = {}) {
  return prisma.course.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    include: {
      topics: {
        orderBy: { number: 'asc' },
        select: {
          id: true,
          number: true,
          title: true,
          openForAll: true,
          _count: { select: { questions: true, access: true } },
        },
      },
    },
  });
}

function findCourse(id) {
  return prisma.course.findUnique({ where: { id } });
}

function createCourse(data) {
  return prisma.course.create({ data });
}

function updateCourse(id, data) {
  return prisma.course.update({ where: { id }, data });
}

function deleteCourse(id) {
  return prisma.course.delete({ where: { id } });
}

// ---------- Mavzular ----------

function listTopics(courseId) {
  return prisma.topic.findMany({
    where: { courseId },
    orderBy: { number: 'asc' },
    include: { _count: { select: { questions: true, access: true } } },
  });
}

function findTopic(id) {
  return prisma.topic.findUnique({ where: { id }, include: { course: true } });
}

function createTopic(data) {
  return prisma.topic.create({ data });
}

function updateTopic(id, data) {
  return prisma.topic.update({ where: { id }, data });
}

function deleteTopic(id) {
  return prisma.topic.delete({ where: { id } });
}

// ---------- Ruxsatlar (har bir o'quvchiga alohida) ----------

async function grantedTopicIds(studentId) {
  const rows = await prisma.topicAccess.findMany({ where: { studentId }, select: { topicId: true } });
  return new Set(rows.map((r) => r.topicId));
}

async function hasAccess(studentId, topic) {
  if (topic.openForAll) return true;
  const row = await prisma.topicAccess.findUnique({
    where: { studentId_topicId: { studentId, topicId: topic.id } },
  });
  return Boolean(row);
}

// Mavzu ruxsatlarini to'liq yangilash: "hammaga ochiq" belgisi va alohida ruxsat berilgan o'quvchilar.
// knownIds — ustoz oynani ochganda ruxsati bor bo'lganlar: oyna ochiq turganda testdan o'tib,
// mavzusi avtomatik ochilgan o'quvchi bu ro'yxatda bo'lmaydi va uning ruxsati o'chirilmaydi.
async function setTopicAccess(topicId, { openForAll, studentIds, knownIds }) {
  const wanted = new Set(studentIds);
  const known = knownIds ? new Set(knownIds) : null;
  return prisma.$transaction(async (tx) => {
    const topic = await tx.topic.findUnique({ where: { id: topicId } });
    const current = await tx.topicAccess.findMany({ where: { topicId }, select: { studentId: true } });
    const had = new Set(current.map((r) => r.studentId));
    const added = [...wanted].filter((id) => !had.has(id));
    const removed = [...had].filter((id) => !wanted.has(id) && (!known || known.has(id)));

    if (removed.length) await tx.topicAccess.deleteMany({ where: { topicId, studentId: { in: removed } } });
    if (added.length) {
      await tx.topicAccess.createMany({ data: added.map((studentId) => ({ studentId, topicId })), skipDuplicates: true });
    }
    const becameOpenForAll = openForAll && !topic.openForAll;
    await tx.topic.update({
      where: { id: topicId },
      data: {
        openForAll,
        openedAt: becameOpenForAll || (added.length && !topic.openedAt) ? new Date() : topic.openedAt,
      },
    });
    return { added, removed, becameOpenForAll, previouslyGranted: [...had] };
  });
}

// Bitta o'quvchi uchun bitta mavzuni ochish/yopish. O'zgarish bo'lsa true qaytaradi.
async function setStudentAccess(studentId, topicId, open) {
  if (open) {
    const existing = await prisma.topicAccess.findUnique({ where: { studentId_topicId: { studentId, topicId } } });
    if (existing) return false;
    await prisma.topicAccess.create({ data: { studentId, topicId } });
    await prisma.topic.updateMany({ where: { id: topicId, openedAt: null }, data: { openedAt: new Date() } });
    return true;
  }
  const removed = await prisma.topicAccess.deleteMany({ where: { studentId, topicId } });
  return removed.count > 0;
}

// O'quvchi uchun darslikdagi navbatdagi yopiq mavzu (savollari bor)
async function nextLockedTopic(studentId, courseId) {
  const [topics, granted] = await Promise.all([listTopics(courseId), grantedTopicIds(studentId)]);
  return topics.find((t) => t._count.questions > 0 && !t.openForAll && !granted.has(t.id)) || null;
}

// Mavzudan keyin keladigan (savollari bor) mavzu
function nextTopic(topic) {
  return prisma.topic.findFirst({
    where: { courseId: topic.courseId, number: { gt: topic.number }, questions: { some: {} } },
    orderBy: { number: 'asc' },
  });
}

// Testdan o'tgan o'quvchiga mavzuni ochish (tranzaksiya ichida; oldin ochilgan bo'lsa — o'zgarishsiz)
async function unlockTopic(tx, studentId, topicId) {
  await tx.topicAccess.createMany({ data: [{ studentId, topicId }], skipDuplicates: true });
  await tx.topic.updateMany({ where: { id: topicId, openedAt: null }, data: { openedAt: new Date() } });
}

module.exports = {
  topicLabel,
  listCourses,
  findCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  listTopics,
  findTopic,
  createTopic,
  updateTopic,
  deleteTopic,
  grantedTopicIds,
  hasAccess,
  setTopicAccess,
  setStudentAccess,
  nextLockedTopic,
  nextTopic,
  unlockTopic,
};
