-- Darsliklar
CREATE TABLE "Course" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "emoji" TEXT NOT NULL DEFAULT '📖',
    "unitName" TEXT NOT NULL DEFAULT 'mavzu',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);

-- Mavjud hadislar birinchi darslikka tegishli bo'ladi
INSERT INTO "Course" ("id", "title", "description", "emoji", "unitName", "sortOrder", "isActive", "updatedAt")
VALUES (1, 'Arba''in Navaviya sharhi', 'Imom Navaviyning qirq hadisi sharhi (Abdulmuhsin al-Qosim)', '📖', 'hadis', 1, true, CURRENT_TIMESTAMP);
SELECT setval(pg_get_serial_sequence('"Course"', 'id'), 1, true);

-- Mavzular ("Hadith" jadvali) darslikka bog'lanadi; raqam darslik ichida takrorlanmaydi
ALTER TABLE "Hadith" ADD COLUMN "courseId" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Hadith" ALTER COLUMN "courseId" DROP DEFAULT;
DROP INDEX "Hadith_number_key";
CREATE UNIQUE INDEX "Hadith_courseId_number_key" ON "Hadith"("courseId", "number");
ALTER TABLE "Hadith" ADD CONSTRAINT "Hadith_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Natijalarda darslik nomi va mavzu belgisi saqlanadi
ALTER TABLE "QuizResult" ADD COLUMN "courseTitle" TEXT,
ADD COLUMN "topicLabel" TEXT;

-- Kirish paroli
ALTER TABLE "Student" ADD COLUMN "isApproved" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "approvedAt" TIMESTAMP(3),
ADD COLUMN "isBlocked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "failedAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lockedUntil" TIMESTAMP(3);

-- Hozirgacha botdan foydalanganlar tasdiqlangan hisoblanadi
UPDATE "Student" SET "isApproved" = true, "approvedAt" = CURRENT_TIMESTAMP;

-- Har bir o'quvchiga alohida ruxsat
CREATE TABLE "TopicAccess" (
    "id" SERIAL NOT NULL,
    "studentId" INTEGER NOT NULL,
    "topicId" INTEGER NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TopicAccess_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TopicAccess_topicId_idx" ON "TopicAccess"("topicId");
CREATE UNIQUE INDEX "TopicAccess_studentId_topicId_key" ON "TopicAccess"("studentId", "topicId");
ALTER TABLE "TopicAccess" ADD CONSTRAINT "TopicAccess_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TopicAccess" ADD CONSTRAINT "TopicAccess_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Hadith"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Sozlamalar
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);
