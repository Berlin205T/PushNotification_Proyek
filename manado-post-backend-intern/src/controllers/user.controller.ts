/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
//^^^^^^^ intentionally disabled cuz this is just an example file
//this is an example file to show how you would create and structure a controller

import bcrypt from 'bcrypt'
import { NextFunction, Request, Response } from "express"
import jwt from 'jsonwebtoken'
import { config } from "../config"
// import { UserPayload } from '../types'

//mockup database
const findUserByEmail = async (email: string) => null
const createUserInDb = async (data: any) => ({ id: '123', ...data })

export const registerUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body

        const hashedPass = await bcrypt.hash(password, config.bcrypt.saltRounds)

        const newUser = await createUserInDb({ email, password: hashedPass })

        res.status(201).json({ message: 'User dibuat!', userId: newUser.id })
    } catch (err) {
        next(err)
    }
}

export const loginUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body
        const user = { id: '123', email: 'test@example.com', password: 'blablabla' }

        //in real controllers, we lookup the user from the database then compare the password hash
        // const isMatch = await bcrypt.compare(password, user.password)
        // if (!user || !isMatch)
        //     throw new UnauthorizedError('Login salah')

        // const payload: UserPayload = { id: user.id, email: user.email }

        // const token = jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.secondsExpiresIn })

        // res.json({ token })
    } catch (err) {
        next(err)
    }
}

export const getProfile = (req: Request, res: Response) => {
    //now we can access req.user cuz it's injected from auth.middleware.ts
    // res.json({ user: req.user })
}