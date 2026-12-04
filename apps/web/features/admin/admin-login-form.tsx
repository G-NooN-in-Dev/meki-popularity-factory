'use client'

import { Button } from '@shared/ui/button'
import { Input } from '@shared/ui/input'
import { Label } from '@shared/ui/label'
import { Spinner } from '@shared/ui/spinner'
import { useActionState } from 'react'

import { type AdminLoginState, loginAdmin } from '@/app/admin/actions'

const initialState = {
	error: null
} satisfies AdminLoginState

function AdminLoginForm() {
	const [state, formAction, pending] = useActionState(loginAdmin, initialState)

	return (
		<form action={formAction} className="flex w-full max-w-sm flex-col gap-4">
			<div className="flex flex-col gap-2">
				<Label htmlFor="admin-password">비밀번호</Label>
				<Input
					id="admin-password"
					name="password"
					type="password"
					autoComplete="current-password"
					required
					aria-invalid={state.error ? true : undefined}
					aria-describedby={state.error ? 'admin-password-error' : undefined}
				/>
			</div>

			{state.error ? (
				<p id="admin-password-error" role="alert" className="text-destructive text-sm">
					{state.error}
				</p>
			) : null}

			<Button type="submit" disabled={pending}>
				{pending ? (
					<>
						확인 중
						<Spinner />
					</>
				) : (
					'확인 완료'
				)}
			</Button>
		</form>
	)
}

export { AdminLoginForm }
