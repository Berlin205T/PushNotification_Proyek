import { Router } from "express";
import { query } from "express-validator";
import * as oauth2Controller from '../controllers/oauth2.controller';
import { handleValidationErrors } from "../middleware/validator.middleware";

const router = Router()

const oAuth2GenValidation = [
    query('secretWord').isString().notEmpty().withMessage('oyaa? ;)'),
    handleValidationErrors,
]

router.get('/gen', oAuth2GenValidation, oauth2Controller.oAuth2Gen)

export default router