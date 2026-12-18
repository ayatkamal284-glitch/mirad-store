"use client"

import { useState } from "react"
import { submitPendingReview } from "@/lib/catalog/forms"

export function ReviewForm({ itemId, itemName }: { itemId: number; itemName: string }) {
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5)
  const [name, setName] = useState("")
  const [comment, setComment] = useState("")
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim() || !comment.trim()) return
    setStatus("sending")
    setErrorMessage("")
    try {
      const result = await submitPendingReview({
        itemId,
        itemName,
        name: name.trim(),
        rating,
        comment: comment.trim(),
      })
      if (!result.synced) {
        setStatus("error")
        setErrorMessage(result.error || "تعذّر إرسال التقييم. حاولي مرة أخرى.")
        return
      }
      setStatus("done")
      setComment("")
      setName("")
      setRating(5)
    } catch {
      setStatus("error")
      setErrorMessage("تعذّر الاتصال بالخادم. تحققي من الإنترنت وأعيدي المحاولة.")
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-brand border border-primary-200 bg-primary-50 p-6" role="status">
        <h3 className="text-lg font-bold text-primary-900">شكراً لمشاركتك تجربتك</h3>
        <p className="mt-2 text-sm leading-7 text-primary-800">
          تم إرسال تقييمك بنجاح وسيظهر بعد المراجعة. رأيك يساعد غيرك على اختيار الأنسب.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 rounded-brand border border-primary-700 px-4 py-2 text-sm font-bold text-primary-800 transition-colors hover:bg-primary-100"
        >
          إضافة تقييم آخر
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-brand border border-black/5 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-bold text-primary-950">أضيفي تقييمك</h3>
      <p className="mt-1 text-sm text-gray-600">تقييمك عن «{itemName}» يظهر بعد المراجعة.</p>

      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-bold text-primary-900">التقييم بالنجوم</legend>
        <div className="flex items-center gap-1" dir="ltr">
          {([1, 2, 3, 4, 5] as const).map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className={`text-3xl leading-none transition-transform hover:scale-110 ${
                star <= rating ? "text-accent-500" : "text-black/15"
              }`}
              aria-label={`${star} من 5 نجوم`}
              aria-pressed={star === rating}
            >
              ★
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-gray-500">اخترت {rating} من 5</p>
      </fieldset>

      <label className="mt-4 block text-sm">
        <span className="mb-1 block font-bold text-primary-900">الاسم</span>
        <input
          type="text"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="input-field"
          placeholder="اسمك"
        />
      </label>

      <label className="mt-4 block text-sm">
        <span className="mb-1 block font-bold text-primary-900">تعليقك</span>
        <textarea
          required
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          className="input-field min-h-28"
          placeholder="كيف كانت تجربتك مع المنتج؟"
          rows={4}
        />
      </label>

      {status === "error" && (
        <div
          role="alert"
          className="mt-4 rounded-brand border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-4 w-full rounded-brand bg-primary-800 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-700 disabled:opacity-60"
      >
        {status === "sending" ? "جارٍ الإرسال…" : "إرسال التقييم للمراجعة"}
      </button>
    </form>
  )
}
