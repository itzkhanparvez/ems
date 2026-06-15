import { Router } from 'express';
import * as ctrl from '../controllers/transaction.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();
router.use(protect);

router.get('/summary', ctrl.getSummary);
router.post('/transfer', ctrl.createTransfer);
router.route('/').get(ctrl.getTransactions).post(ctrl.createTransaction);
router.route('/:id').get(ctrl.getTransaction).patch(ctrl.updateTransaction).delete(ctrl.deleteTransaction);

export default router;
