import { Router } from "express";
import { body, query } from "express-validator";
import * as mparcade from '../controllers/mparcade.controller';
import { protect } from "../middleware/auth.middleware";
import { handleValidationErrors } from "../middleware/validator.middleware";

const router = Router()

const submitGameSessionValidation = [
    protect,
    body('sessionData').isObject().notEmpty().withMessage('sessionData tidak boleh kosong!'),
    body('mpUserId').isString().notEmpty().withMessage('mpUserId tidak boleh kosong!'),
    handleValidationErrors,
]

const adminTriggerLeaderboardsUpdateValidation = [
    query('secretWord').isString().notEmpty().withMessage('menarik ;)'),
    handleValidationErrors,
]

const adminTriggerLeaderboardsSeasonResetValidation = [
    query('secretWord').isString().notEmpty().withMessage('menarik ;)'),
    handleValidationErrors,
]

router.post('/submitGameSession', submitGameSessionValidation, mparcade.submitGameSession)
router.get('/adminTriggerLeaderboardsUpdate', adminTriggerLeaderboardsUpdateValidation, mparcade.adminTriggerLeaderboardsUpdate)
router.get('/adminTriggerBackupAndLeaderboardsSeasonReset', adminTriggerLeaderboardsSeasonResetValidation, mparcade.adminTriggerBackupAndLeaderboardsSeasonReset)


export default router