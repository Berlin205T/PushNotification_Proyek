import { Router } from "express";
import { oneOf, query } from "express-validator";
import * as oauth2uriController from '../controllers/oauth2uri.controller';
import { handleValidationErrors } from "../middleware/validator.middleware";

const router = Router()

const googleOAuthRedirectValidation = [
    oneOf([
        query('code').isString().notEmpty().withMessage('Kode otorisasi OAuth2 dibutuhkan'),
        query('error').isString().notEmpty()
    ]),
    handleValidationErrors,
]

router.get('/', googleOAuthRedirectValidation, oauth2uriController.oAuth2Callback)

export default router