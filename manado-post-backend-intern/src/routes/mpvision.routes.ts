import { Router } from "express";
import * as mpvision from '../controllers/mpvision.controller';
import { protect } from "../middleware/auth.middleware";
import { handleValidationErrors } from "../middleware/validator.middleware";
import { query } from "express-validator";

const router = Router()

const getVideosListValidation = [
    protect,
    query('limit').isInt({ min: 1, max: 50 }).optional().withMessage('limit harus berupa angka antara 1 sampai 50!'),
    query('offset').isInt({ min: 0 }).optional().withMessage('offset harus berupa angka non-negatif!'),
    handleValidationErrors,
]

router.get('/getVideosList', getVideosListValidation, mpvision.getVideosList)

export default router