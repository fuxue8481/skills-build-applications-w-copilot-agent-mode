import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireObjectId(value: unknown, field: string): string {
  if (typeof value !== 'string' || !mongoose.Types.ObjectId.isValid(value)) {
    throw httpError(400, `${field} must be a valid ID`);
  }
  return value;
}

function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw httpError(400, `${field} is required`);
  }
  return value.trim();
}

export async function listActivities() {
  return Activity.find().sort({ occurredAt: -1 }).lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) {
    throw httpError(400, 'Activity payload must be an object');
  }

  const userId = requireObjectId(input.userId, 'userId');
  const teamId = requireObjectId(input.teamId, 'teamId');
  const type = requireNonEmptyString(input.type, 'type');

  const minutes = input.minutes;
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError(400, 'minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user) {
    throw httpError(404, 'User not found');
  }
  if (!team) {
    throw httpError(404, 'Team not found');
  }

  // Points track active minutes one-to-one, matching the seeded records.
  const points = minutes;
  const occurredAt = new Date();

  try {
    const activity = await Activity.create({
      user: user._id,
      team: team._id,
      type,
      minutes,
      points,
      occurredAt,
    });
    return activity.toObject();
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      throw httpError(400, error.message);
    }
    throw error;
  }
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) {
    throw httpError(400, 'Team payload must be an object');
  }

  const name = requireNonEmptyString(input.name, 'name');
  const mascot = requireNonEmptyString(input.mascot, 'mascot');

  let members: string[] = [];
  if (input.members !== undefined) {
    if (!Array.isArray(input.members)) {
      throw httpError(400, 'members must be an array of user IDs');
    }
    members = input.members.map((member) => requireObjectId(member, 'members'));
    members = [...new Set(members)];
  }

  try {
    const team = await Team.create({ name, mascot, members });
    if (members.length > 0) {
      await User.updateMany({ _id: { $in: members } }, { $set: { team: team._id } });
    }
    return team.toObject();
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      throw httpError(400, error.message);
    }
    throw error;
  }
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);

  const pointsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

const focusByActivityType: Record<string, string> = {
  run: 'endurance',
  cycle: 'endurance',
  cycling: 'endurance',
  swim: 'endurance',
  swimming: 'endurance',
  walk: 'endurance',
  hike: 'endurance',
  row: 'endurance',
  strength: 'strength',
  weights: 'strength',
  lifting: 'strength',
  yoga: 'mobility',
  stretch: 'mobility',
  mobility: 'mobility',
};

export async function suggestWorkouts(userEmail: string) {
  const email = decodeURIComponent(userEmail).trim().toLowerCase();
  const user = await User.findOne({ email });
  if (!user) {
    throw httpError(404, 'User not found');
  }

  const [recentActivities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean(),
    Workout.find().lean(),
  ]);

  if (workouts.length === 0) {
    return [];
  }

  const goal = (user.fitnessGoal ?? '').toLowerCase();
  const recentType = recentActivities[0]?.type?.toLowerCase();
  const recentFocus = recentType ? focusByActivityType[recentType] : undefined;

  const hasFocus = (focus?: string) =>
    Boolean(focus) && workouts.some((workout) => workout.focus.toLowerCase() === focus);

  // Prefer the stored goal when a matching workout exists; otherwise follow
  // the pattern of the user's most recent activity.
  const primaryFocus = hasFocus(goal) ? goal : hasFocus(recentFocus) ? recentFocus : goal;

  const sorted = [...workouts].sort((a, b) => {
    const aMatch = a.focus.toLowerCase() === primaryFocus ? 0 : 1;
    const bMatch = b.focus.toLowerCase() === primaryFocus ? 0 : 1;
    return aMatch - bMatch || a.title.localeCompare(b.title);
  });

  return sorted.map((workout) => {
    const isPrimary = workout.focus.toLowerCase() === primaryFocus;
    const reason = isPrimary
      ? `Matches your ${goal || primaryFocus} goal${recentType ? ` and your recent ${recentType} activity` : ' and your recent activity pattern'}`
      : 'A complementary option alongside your recent activity';
    return {
      title: workout.title,
      focus: workout.focus,
      minutes: workout.minutes,
      difficulty: workout.difficulty,
      reason,
    };
  });
}

export { User };
