import { Router } from "express";
import { body } from "express-validator";
import * as auth from '../controllers/adminAuth.controller';
import { handleValidationErrors } from "../middleware/validator.middleware";

const router = Router()

const adminLoginValidation = [
    body('token').isString().notEmpty().withMessage('mesti ada token!'),
    handleValidationErrors,
]

router.post('/adminLogin', adminLoginValidation, auth.adminLoginWithFirebase)

export default router