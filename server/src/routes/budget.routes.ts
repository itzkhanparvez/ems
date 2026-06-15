import { Router } from 'express';
import * as ctrl from '../controllers/budget.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();
router.use(protect);

router.route('/').get(ctrl.getBudgets).post(ctrl.createBudget);
router.route('/:id').patch(ctrl.updateBudget).delete(ctrl.deleteBudget);

export default router;
