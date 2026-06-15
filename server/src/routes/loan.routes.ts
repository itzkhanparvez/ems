import { Router } from 'express';
import * as ctrl from '../controllers/loan.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();
router.use(protect);

router.get('/summary', ctrl.getLoanSummary);
router.route('/').get(ctrl.getLoans).post(ctrl.createLoan);
router.route('/:id').get(ctrl.getLoan).patch(ctrl.updateLoan);
router.post('/:id/payment', ctrl.recordLoanPayment);

export default router;
