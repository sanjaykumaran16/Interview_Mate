export const XP_THRESHOLDS = [0, 500, 1500, 4000, 10000];
export const LEVEL_NAMES = [
  'Interview Rookie',
  'Rising Candidate',
  'Interview Pro',
  'Interview Master',
  'Elite Interviewer',
];
export const MAX_LEVEL = XP_THRESHOLDS.length;

export function calculateLevelFromXp(xp) {
  let level = 1;
  for (let i = XP_THRESHOLDS.length - 1; i >= 0; i--) {
    if (xp >= XP_THRESHOLDS[i]) {
      level = i + 1;
      break;
    }
  }
  return Math.min(level, MAX_LEVEL);
}

export function getGamificationFromXp(xp) {
  const level = calculateLevelFromXp(xp);
  const currentLevelXP = XP_THRESHOLDS[level - 1] || 0;
  const isMaxLevel = level >= MAX_LEVEL;
  const nextLevelXP = isMaxLevel ? XP_THRESHOLDS[MAX_LEVEL - 1] : XP_THRESHOLDS[level];
  const xpInLevel = xp - currentLevelXP;
  const xpNeededForNext = isMaxLevel ? 0 : nextLevelXP - currentLevelXP;
  const progress = isMaxLevel
    ? 100
    : Math.min(100, Math.round((xpInLevel / xpNeededForNext) * 100));

  return {
    xp,
    level,
    levelName: LEVEL_NAMES[level - 1] || 'Elite Interviewer',
    currentLevelXP,
    nextLevelXP,
    progress,
    xpInLevel,
    xpNeededForNext,
    isMaxLevel,
  };
}

/**
 * Sync stored level with total XP and return gamification stats.
 */
export async function syncUserGamification(prisma, userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { xp: true, level: true, streak: true },
  });
  if (!user) return null;

  const gamification = getGamificationFromXp(user.xp);

  if (gamification.level !== user.level) {
    await prisma.user.update({
      where: { id: userId },
      data: { level: gamification.level },
    });
  }

  return { ...gamification, streak: user.streak };
}
