import { Router } from 'express';
import * as ctrl from '../controllers/category.controller';
import { protect } from '../middleware/auth.middleware';

const router = Router();
router.use(protect);

router.route('/').get(ctrl.getCategories).post(ctrl.createCategory);
router.route('/:id').patch(ctrl.updateCategory).delete(ctrl.deleteCategory);

export default router;
