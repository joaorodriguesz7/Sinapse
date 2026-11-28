import { SignJWT, jwtVerify } from 'jose';
import { env } from '../config/env.js';

const encoder = new TextEncoder();

export interface AccessTokenClaims {
  sub: string;
  email: string;
}

export async function signAccessToken(claims: AccessTokenClaims): Promise<string> {
  return new SignJWT({ email: claims.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(encoder.encode(env.JWT_ACCESS_SECRET));
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const { payload } = await jwtVerify(token, encoder.encode(env.JWT_ACCESS_SECRET));
  return {
    sub: String(payload.sub),
    email: String(payload.email ?? ''),
  };
}
