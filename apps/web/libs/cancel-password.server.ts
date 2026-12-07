import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

/** salt:hash (hex) 형태로 저장 */
function hashCancelPassword(password: string): string {
	const salt = randomBytes(16).toString('hex')
	const hash = scryptSync(password, salt, 32).toString('hex')
	return `${salt}:${hash}`
}

function verifyCancelPassword(password: string, stored: string | null | undefined): boolean {
	if (!stored) {
		return false
	}

	const [salt, expectedHash] = stored.split(':')

	if (!salt || !expectedHash) {
		return false
	}

	const actualHash = scryptSync(password, salt, 32).toString('hex')
	const actualBuffer = Buffer.from(actualHash, 'hex')
	const expectedBuffer = Buffer.from(expectedHash, 'hex')

	if (actualBuffer.length !== expectedBuffer.length) {
		return false
	}

	return timingSafeEqual(actualBuffer, expectedBuffer)
}

export { hashCancelPassword, verifyCancelPassword }
