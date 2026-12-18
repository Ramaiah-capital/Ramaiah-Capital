import { useState, useEffect } from 'react';
import { Star, Quote, X, Send, User, Phone, MessageSquare } from 'lucide-react';
import { Button, Modal } from './ui';
import { getTestimonials, submitTestimonial } from '../services/contentService';

export default function Testimonials() {
  const [testimonials, setTestimonials] = useState(() => getTestimonials().approved);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '', text: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Listen for testimonial updates
  useEffect(() => {
    const handleUpdate = () => {
      setTestimonials(getTestimonials().approved);
    };
    
    window.addEventListener('contentUpdated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    
    return () => {
      window.removeEventListener('contentUpdated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.phone.trim() || !formData.text.trim()) {
      alert('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    
    try {
      submitTestimonial(formData);
      setSubmitSuccess(true);
      setFormData({ name: '', phone: '', text: '' });
      
      setTimeout(() => {
        setSubmitSuccess(false);
        setIsModalOpen(false);
      }, 3000);
    } catch (error) {
      console.error('Error submitting testimonial:', error);
      alert('Failed to submit testimonial. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenModal = () => {
    setIsModalOpen(true);
    setSubmitSuccess(false);
  };

  // Duplicate testimonials for seamless infinite scroll
  const duplicatedTestimonials = [...testimonials, ...testimonials];

  return (
    <>
      <section className="bg-gradient-to-br from-[#fff5f6] via-white to-[#fff5f6] py-16 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 xl:px-20">
          {/* Section Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 text-[#e63847] rounded-full text-sm font-medium mb-4">
              <Star className="w-4 h-4 fill-current" />
              <span>Customer Testimonials</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#171717] mb-4">
              What Our Customers Say
            </h2>
            <p className="text-lg text-[#666] max-w-2xl mx-auto">
              Real experiences from customers who trusted Ramaiah Capital for their financial needs
            </p>
          </div>

          {/* Testimonials Carousel or Empty State */}
          {testimonials.length === 0 ? (
            <div className="text-center py-12 mb-10">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-8 h-8 text-[#e63847]" />
                </div>
                <h3 className="text-xl font-bold text-[#171717] mb-2">Be the First to Share!</h3>
                <p className="text-[#666] mb-6">
                  Help others by sharing your experience with Ramaiah Capital. Your testimonial will be reviewed and published soon.
                </p>
              </div>
            </div>
          ) : (
            <div className="relative mb-10">
              {/* Scrolling Container */}
              <div className="testimonials-scroll-wrapper">
                <div className="testimonials-scroll-track">
                  {duplicatedTestimonials.map((testimonial, index) => (
                    <div
                      key={`testimonial-${index}`}
                      className="testimonial-card"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <Quote className="w-7 h-7 text-[#e63847] opacity-50" />
                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#e63847] text-[#e63847]" />
                          ))}
                        </div>
                      </div>
                      
                      <p className="text-[#333] text-[14px] leading-relaxed mb-3 line-clamp-4" style={{ minHeight: '80px' }}>
                        "{testimonial.text}"
                      </p>
                      
                      <div className="pt-3 border-t border-gray-100">
                        <p className="font-semibold text-[#171717] text-sm">{testimonial.name}</p>
                        <p className="text-xs text-[#666] mt-0.5">Verified Customer</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Gradient overlays for fade effect */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#fff5f6] via-[#fff5f6]/80 to-transparent z-10"></div>
              <div className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#fff5f6] via-[#fff5f6]/80 to-transparent z-10"></div>
            </div>
          )}

          {/* Add Review Button */}
          <div className="text-center">
            <Button
              onClick={handleOpenModal}
              size="lg"
              className="inline-flex items-center gap-2"
            >
              <MessageSquare className="w-5 h-5" />
              Share Your Experience
            </Button>
            <p className="text-sm text-[#666] mt-3">
              Your feedback helps us serve you better
            </p>
          </div>
        </div>

        {/* Inline CSS for smooth scrolling animation */}
        <style>{`
          .testimonials-scroll-wrapper {
            overflow: hidden;
            width: 100%;
          }

          .testimonials-scroll-track {
            display: flex;
            gap: 1.5rem;
            width: fit-content;
            animation: scroll-left ${testimonials.length * 8}s linear infinite;
          }

          /* Pause animation on hover of entire section */
          .testimonials-scroll-wrapper:hover .testimonials-scroll-track {
            animation-play-state: paused;
          }

          /* Pause on individual card hover */
          .testimonial-card:hover {
            transform: scale(1.02);
            transition: transform 0.3s ease;
          }

          .testimonial-card {
            flex-shrink: 0;
            width: 420px;
            background: white;
            border-radius: 0.75rem;
            padding: 1.25rem;
            box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
            border: 1px solid #e5e5e5;
            transition: all 0.3s ease;
          }

          .testimonial-card:hover {
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
            cursor: pointer;
          }

          @keyframes scroll-left {
            0% {
              transform: translateX(0);
            }
            100% {
              transform: translateX(calc(-420px * ${testimonials.length} - 1.5rem * ${testimonials.length}));
            }
          }

          /* Responsive */
          @media (max-width: 768px) {
            .testimonial-card {
              width: 340px;
            }

            @keyframes scroll-left {
              0% {
                transform: translateX(0);
              }
              100% {
                transform: translateX(calc(-340px * ${testimonials.length} - 1.5rem * ${testimonials.length}));
              }
            }
          }

          @media (max-width: 480px) {
            .testimonial-card {
              width: 300px;
            }

            @keyframes scroll-left {
              0% {
                transform: translateX(0);
              }
              100% {
                transform: translateX(calc(-300px * ${testimonials.length} - 1.5rem * ${testimonials.length}));
              }
            }
          }
        `}</style>
      </section>

      {/* Testimonial Submission Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => !isSubmitting && setIsModalOpen(false)}
        closeOnBackdrop={false}
        title="Share Your Experience"
      >
        {submitSuccess ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-[#171717] mb-2">Thank You!</h3>
            <p className="text-[#666]">
              Your testimonial has been submitted successfully.
              <br />
              It will appear on the website after admin approval.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <p className="text-sm text-[#666]">
              Share your experience with Ramaiah Capital. Your feedback will be reviewed before being published.
            </p>

            {/* Name Field */}
            <div>
              <label className="block text-sm font-medium text-[#171717] mb-2">
                <User className="w-4 h-4 inline mr-1" />
                Your Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter your full name"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent text-[15px]"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* Phone Field */}
            <div>
              <label className="block text-sm font-medium text-[#171717] mb-2">
                <Phone className="w-4 h-4 inline mr-1" />
                Phone Number *
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent text-[15px]"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* Testimonial Text */}
            <div>
              <label className="block text-sm font-medium text-[#171717] mb-2">
                <MessageSquare className="w-4 h-4 inline mr-1" />
                Your Testimonial *
              </label>
              <textarea
                value={formData.text}
                onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                placeholder="Share your experience with Ramaiah Capital..."
                rows={5}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#e63847] focus:border-transparent text-[15px] resize-none"
                required
                disabled={isSubmitting}
              />
              <p className="text-xs text-[#666] mt-1">
                Minimum 50 characters recommended
              </p>
            </div>

            {/* Disclaimer */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-xs text-blue-800">
                <strong>Note:</strong> Your testimonial will be reviewed by our team before being published on the website. We reserve the right to edit or reject submissions that don't meet our guidelines.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 px-4 py-3 bg-[#e63847] text-white rounded-lg hover:bg-[#c4303c] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Testimonial
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
