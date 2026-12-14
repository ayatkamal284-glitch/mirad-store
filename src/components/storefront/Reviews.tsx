"use client";

import React from "react"

/**
 * Product Reviews Component
 * Displays product reviews with star ratings
 * Includes form for submitting new reviews
 * RTL compatible
 */

interface ReviewItem {
  id: number
  rating: 1 | 2 | 3 | 4 | 5
  title_ar: string | null
  title_en: string | null
  comment_ar: string
  comment_en: string | null
  created_at: string
  user_name: string
}

interface ReviewsProps {
  itemId: number
  reviews: ReviewItem[]
  onSubmit?: (rating: 1 | 2 | 3 | 4 | 5, comment: string, name: string) => void
}

export const Reviews: React.FC<ReviewsProps> = ({ itemId, reviews, onSubmit }) => {
  // Calculate average rating
  const avgRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0

  const [name, setName] = React.useState('')
  const [comment, setComment] = React.useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (onSubmit && name.trim() && comment.trim()) {
      onSubmit(5, comment, name) // Default to 5 stars for now, or could use a star picker
      setName('')
      setComment('')
    }
  }

  return (
    <div className="arabic">
      {/* Average Rating */}
      {reviews.length > 0 && (
        <div className="mb-6">
          <div className="flex items-baseline gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <span key={star} className={star <= Math.floor(avgRating) ? 'text-yellow-500' : 'text-gray-300'}>
                ★
              </span>
            ))}
            <span className="ml-2 text-sm text-gray-600">
              {reviews.length} تعليق
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            متوسط التقييم: {avgRating.toFixed(1)} من 5
          </p>
        </div>
      )}

      {/* Reviews List */}
      {reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="arabic border rounded p-4">
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-yellow-500">
                  {[1, 2, 3, 4, 5].map((star) => star <= review.rating ? '★' : '').join('')}
                </span>
                <span className="text-sm text-gray-600">
                  {review.user_name}
                </span>
              </div>
              {review.title_ar && (
                <h4 className="font-medium mb-1">{review.title_ar}</h4>
              )}
              <p className="text-gray-700 line-clamp-3">
                {review.comment_ar}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* No reviews message */}
      {reviews.length === 0 && (
        <p className="text-center text-gray-400 py-8">
          لا توجد تقييمات بعد
        </p>
      )}

      {/* Add Review Form */}
      {reviews.length < 5 && ( // Allow up to 5 reviews for demo
        <form onSubmit={handleSubmit} className="mt-6 p-4 border rounded">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              اسمك
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border rounded text-arabic"
              placeholder="اسمك"
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              تعليقك
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full px-3 py-2 border rounded h-24 text-arabic"
              placeholder="اكتب تعليقك هنا..."
              required
            ></textarea>
          </div>

          <button
            type="submit"
            className="w-full bg-primary-600 text-white px-4 py-2 rounded text-sm hover:bg-primary-500 transition-colors"
          >
            إرسال التقييم
          </button>
        </form>
      )}
    </div>
  )
}