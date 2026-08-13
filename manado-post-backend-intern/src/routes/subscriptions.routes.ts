import { Router } from "express";
import { body } from "express-validator";
import * as purchaseController from '../controllers/purchase.controller';
import { handleValidationErrors } from "../middleware/validator.middleware";
import { protect } from "../middleware/auth.middleware";
const router = Router()

const verifyTransactionValidation = [
    protect,
    body('receipt').notEmpty().withMessage('receipt diperlukan'),
    body('productId').notEmpty().withMessage('productId diperlukan'),
    body('packageName').notEmpty().withMessage('packageName diperlukan'),
    body('mpUserId').notEmpty().withMessage('mpUserId diperlukan'),
    handleValidationErrors
]

router.post('/verifyTransaction', verifyTransactionValidation, purchaseController.validateGooglePurchase)
router.post('/verifyTransactionIos', verifyTransactionValidation, purchaseController.validateApplePurchase)

export default router