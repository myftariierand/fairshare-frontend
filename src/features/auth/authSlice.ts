import { createSlice, PayloadAction } from '@reduxjs/toolkit'

import {
    getImpersonation,
    type Impersonation
} from '@/features/auth/impersonation'

type AuthState = {
    token: string | null
    emailVerified: boolean
    // Name of the user an admin is viewing the app as, in this tab only
    impersonating: string | null
}

const impersonation = getImpersonation()

const initialState: AuthState = {
    token: impersonation?.accessToken ?? null,
    emailVerified: false,
    impersonating: impersonation?.name ?? null
}

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (
            state,
            action: PayloadAction<{ accessToken: string }>
        ) => {
            const { accessToken } = action.payload
            state.token = accessToken
        },
        impersonate: (state, action: PayloadAction<Impersonation>) => {
            state.token = action.payload.accessToken
            state.impersonating = action.payload.name
        },
        setVerified: (state, action: PayloadAction<boolean>) => {
            state.emailVerified = action.payload
        },
        logout: state => {
            state.token = null
        }
    }
})

export const { setCredentials, setVerified, logout, impersonate } =
    authSlice.actions

export default authSlice.reducer
