import { redis } from "../db";

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

function userKey(id: number) {
  return `user:${id}`;
}

function emailIndexKey(email: string) {
  return `user:email:${email.toLowerCase()}`;
}

function usernameIndexKey(username: string) {
  return `user:username:${username.toLowerCase()}`;
}

function parseUser(id: number, data: Record<string, string>): UserRecord {
  return {
    id,
    username: data.username ?? "",
    email: data.email ?? "",
    passwordHash: data.passwordHash ?? "",
    createdAt: data.createdAt ?? "",
  };
}

export async function getUserById(id: number): Promise<UserRecord | null> {
  const data = await redis.hgetall(userKey(id));
  if (!data || Object.keys(data).length === 0) return null;
  return parseUser(id, data);
}

async function findUserByIndex(indexKey: string): Promise<UserRecord | null> {
  const id = await redis.get(indexKey);
  if (!id) return null;
  return getUserById(Number(id));
}

export function findUserByEmail(email: string): Promise<UserRecord | null> {
  return findUserByIndex(emailIndexKey(email));
}

export function findUserByUsername(username: string): Promise<UserRecord | null> {
  return findUserByIndex(usernameIndexKey(username));
}

export async function createUser(input: {
  username: string;
  email: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const id = await redis.incr("counter:user:id");
  const createdAt = new Date().toISOString();

  await redis.hset(userKey(id), {
    id,
    username: input.username,
    email: input.email,
    passwordHash: input.passwordHash,
    createdAt,
  });
  await redis.set(emailIndexKey(input.email), String(id));
  await redis.set(usernameIndexKey(input.username), String(id));

  return { id, username: input.username, email: input.email, passwordHash: input.passwordHash, createdAt };
}
