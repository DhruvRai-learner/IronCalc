import type { Config, Role } from '../domain/model.ts'
export const guide: Record<Config['goal'], Record<Role, [number, number, number]>> = {
  Strength: { Compound: [3, 5, 180], Accessory: [6, 8, 90], Skill: [4, 6, 90] },
  Hypertrophy: { Compound: [8, 10, 90], Accessory: [10, 15, 60], Skill: [6, 10, 60] },
  'Strength + Hypertrophy': { Compound: [4, 6, 150], Accessory: [8, 12, 75], Skill: [5, 8, 90] },
  Endurance: { Compound: [13, 16, 60], Accessory: [15, 20, 45], Skill: [10, 15, 45] },
}
export const patterns: Record<Config['split'], string[]> = {
  Push: ['press', 'overhead', 'incline', 'lateral', 'triceps', 'control', 'core'],
  Pull: ['row', 'vertical', 'rear', 'curl', 'hinge', 'core', 'control'],
  Legs: ['squat', 'hinge', 'lunge', 'calves', 'bridge', 'core'],
  Upper: ['press', 'row', 'overhead', 'vertical', 'curl', 'triceps', 'rear'],
  Lower: ['hinge', 'squat', 'bridge', 'lunge', 'calves', 'core'],
  'Full Body': ['squat', 'press', 'row', 'hinge', 'overhead', 'core', 'curl'],
  Calisthenics: ['control', 'hang', 'press', 'squat', 'row', 'dip', 'core', 'bridge', 'lunge'],
}
export function warmup(c: Config) {
  const upper = ['Arm circles · 10 each way', 'Scapular push-ups · 8 reps', 'Wall slides · 8 reps']
  const lower = ['Hip circles · 8 each way', 'Air squats · 10 reps', 'Glute bridges · 10 reps']
  return ['Legs', 'Lower'].includes(c.split)
    ? lower
    : c.split === 'Pull'
      ? ['Arm swings · 10 reps', 'Prone W pulls · 8 reps', 'Hip hinges · 10 reps']
      : ['Push', 'Upper'].includes(c.split)
        ? upper
        : [upper[0], lower[1], upper[1]]
}
