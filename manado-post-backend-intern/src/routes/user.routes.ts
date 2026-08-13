//example class for setting up express.js routing and connecting it to our controllers

import { Router } from "express";
import { body } from "express-validator";
import * as userController from '../controllers/user.controller';
import { protect } from "../middleware/auth.middleware";
import { handleValidationErrors } from "../middleware/validator.middleware";

const router = Router()

const registerValidation = [
    body('email').isEmail().withMessage('Masukkan email valid'),
    body('password').isLength({ min: 6 }).withMessage('Password minimal 6 karakter'),
    handleValidationErrors
]

const loginValidation = [
    body('email').isEmail().withMessage('Masukkan email valid'),
    body('password').notEmpty().withMessage('Password diperlukan'),
    handleValidationErrors
]

router.post('/register', registerValidation, userController.registerUser)
router.post('/login', loginValidation, userController.loginUser)

//contoh route yang pake validasi jwt
router.get('/profile', protect, userController.getProfile)

export default router