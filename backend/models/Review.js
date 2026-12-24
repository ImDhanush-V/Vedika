import { query } from '../config/db.js';
import { createPgModel } from '../db/pgModel.js';
import Product from './Product.js';

const Review = createPgModel({
    modelName: 'Review',
    tableName: 'reviews',
    fieldMap: {
        product: 'product_id',
        user: 'user_id',
        userName: 'user_name',
        userEmail: 'user_email',
        rating: 'rating',
        title: 'title',
        comment: 'comment',
        verifiedPurchase: 'verified_purchase',
        orderId: 'order_id',
        helpfulVotes: 'helpful_votes',
        helpfulVoters: 'helpful_voters',
        isApproved: 'is_approved',
        adminResponse: 'admin_response',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    },
    jsonbFields: ['helpfulVoters', 'adminResponse'],
    numberFields: ['rating', 'helpfulVotes'],
    hiddenFields: ['helpfulVoters'],
    defaults: {
        verifiedPurchase: false,
        helpfulVotes: 0,
        helpfulVoters: [],
        isApproved: true,
    },
    populates: {
        product: { model: 'Product' },
        user: { model: 'User' },
    },
    statics: {
        async calculateAverageRating(productId) {
            if (!productId) return;
            const res = await query(
                `SELECT COALESCE(AVG(rating), 0)::float AS avg_rating, COUNT(*)::int AS num_reviews
                 FROM reviews
                 WHERE product_id = $1 AND is_approved = TRUE`,
                [String(productId)]
            );
            const avg = Number(res.rows[0]?.avg_rating || 0);
            const count = Number(res.rows[0]?.num_reviews || 0);

            await Product.findByIdAndUpdate(String(productId), {
                rating: count > 0 ? Math.round(avg * 10) / 10 : 0,
                reviews: count,
            });
        },
    },
    postSave: async function () {
        await Review.calculateAverageRating(this.product?._id || this.product);
    },
    postRemove: async function () {
        await Review.calculateAverageRating(this.product?._id || this.product);
    },
});

export default Review;
