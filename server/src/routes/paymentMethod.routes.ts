import { Router } from 'express';
import * as ctrl from '../controllers/paymentMethod.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();
router.use(protect);

router.route('/').get(ctrl.getPaymentMethods).post(ctrl.createPaymentMethod);
router.route('/:id').get(ctrl.getPaymentMethod).patch(ctrl.updatePaymentMethod).delete(ctrl.deletePaymentMethod);
router.post('/:id/charges', ctrl.addCharge);
router.delete('/:id/charges/:chargeId', ctrl.removeCharge);

export default router;
