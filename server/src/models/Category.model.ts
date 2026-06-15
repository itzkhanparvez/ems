import mongoose, { Document, Schema } from 'mongoose';

export type CategoryType = 'income' | 'expense';

export interface ICategory extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  parentCategory?: mongoose.Types.ObjectId;
  isDefault: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [50, 'Category name cannot exceed 50 characters'],
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: [true, 'Category type is required'],
    },
    icon: { type: String, default: '📁' },
    color: { type: String, default: '#6366f1' },
    parentCategory: { type: Schema.Types.ObjectId, ref: 'Category' },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ user: 1, type: 1 });
categorySchema.index({ user: 1, name: 1 }, { unique: true });

const Category = mongoose.model<ICategory>('Category', categorySchema);
export default Category;
