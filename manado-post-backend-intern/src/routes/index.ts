import { Router } from 'express'
import mpvisionRoutes from './mpvision.routes'
import oauth2Routes from './oauth2.routes'
import oauth2uriRoutes from './oauth2uri.routes'
import mparcadeRoutes from './mparcade.routes'
import subscriptionRoutes from './subscriptions.routes'

const router = Router()

router.use('/mpvision', mpvisionRoutes)
router.use('/googleoauthredirect', oauth2uriRoutes)
router.use('/oauth2', oauth2Routes)
router.use('/mparcade', mparcadeRoutes)
router.use('/subscriptions', subscriptionRoutes)

export default router