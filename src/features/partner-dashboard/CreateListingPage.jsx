import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Info, ShieldAlert } from 'lucide-react';
import { PartnerHeaderBar } from '../../components/restaurant/PartnerHeaderBar';
import { COMMON_ALLERGENS, FOOD_IMAGE_PRESETS } from '../../data/mockListings';
import { useApp } from '../../store/AppContext';
import { Button } from '../../components/ui/Button';
import { DietaryMarker } from '../../components/ui/DietaryMarker';
import { calculateDiscountPercent } from '../../utils/currency';
import { validateListingPayload } from '../../utils/validation';

const CATEGORIES = ['Meals', 'Snacks', 'Bakery', 'Beverages'];

export function CreateListingPage() {
  const navigate = useNavigate();
  const { activePartnerRestaurantId, restaurants, createListing, showToast } = useApp();
  const activeRestaurant =
    restaurants.find((r) => r.id === activePartnerRestaurantId) || restaurants[0];

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Meals',
    cuisine: activeRestaurant?.cuisine?.[0] || 'North Indian',
    dietaryType: 'veg',
    allergens: [],
    customAllergen: '',
    imageUrl: FOOD_IMAGE_PRESETS[0].url,
    originalPrice: '',
    lastCallPrice: '',
    quantityAvailable: '4',
    preparedAt: '',
    packedAt: '',
    pickupStart: '',
    pickupEnd: '',
    consumeBy: '',
    handlingInstructions: '',
    pickupInstructions: activeRestaurant?.pickupNote || '',
    safetyConfirmed: false,
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const toggleAllergen = (name) => {
    setForm((prev) => {
      const exists = prev.allergens.includes(name);
      return {
        ...prev,
        allergens: exists
          ? prev.allergens.filter((a) => a !== name)
          : [...prev.allergens, name],
      };
    });
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setField('imageUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const previewDiscount = calculateDiscountPercent(form.originalPrice, form.lastCallPrice);

  const handleSubmit = (e) => {
    e.preventDefault();
    const allAllergens = form.customAllergen.trim()
      ? Array.from(new Set([...form.allergens, form.customAllergen.trim()]))
      : form.allergens;

    const payload = {
      ...form,
      restaurantId: activePartnerRestaurantId,
      allergens: allAllergens,
    };

    const validation = validateListingPayload(payload, { nowMs: Date.now(), isEdit: false });
    if (!validation.isValid) {
      setErrors(validation.errors);
      showToast({
        title: 'Check required fields',
        description: 'Please resolve the highlighted validation issues.',
        tone: 'danger',
      });
      return;
    }

    setSubmitting(true);
    try {
      const created = createListing(payload);
      showToast({
        title: 'Surplus listing published!',
        description: `${created.title} is now live for students around campus.`,
        tone: 'success',
      });
      navigate('/partner/listings');
    } catch (err) {
      setErrors(err.validationErrors || { form: err.message });
      showToast({
        title: 'Could not publish listing',
        description: err.message,
        tone: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/partner"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-lc-ink/80 hover:text-lc-orange-dark"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to Partner Overview
      </Link>

      <PartnerHeaderBar
        title="List Today's Surplus"
        subtitle="Publish confirmed, unserved end-of-day portions for student pickup."
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Section 1: Dish & Dietary Details */}
        <section className="lc-card p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-lc-ink">1. Dish &amp; portion details</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="item-title" className="block text-sm font-medium text-lc-ink mb-1">
                Item / box title *
              </label>
              <input
                id="item-title"
                type="text"
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder="e.g. Dal Makhani & Jeera Rice Box"
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.title && <p className="text-xs text-lc-danger mt-1">{errors.title}</p>}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="item-desc" className="block text-sm font-medium text-lc-ink mb-1">
                Description &amp; portion details *
              </label>
              <textarea
                id="item-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="State portion weight/contents clearly (e.g. 400g rice bowl with 2 rotis and pickle, unserved batch)."
                className="w-full p-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.description && (
                <p className="text-xs text-lc-danger mt-1">{errors.description}</p>
              )}
            </div>

            <div>
              <label htmlFor="item-cat" className="block text-sm font-medium text-lc-ink mb-1">
                Category *
              </label>
              <select
                id="item-cat"
                value={form.category}
                onChange={(e) => setField('category', e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-cuisine" className="block text-sm font-medium text-lc-ink mb-1">
                Cuisine *
              </label>
              <input
                id="item-cuisine"
                type="text"
                value={form.cuisine}
                onChange={(e) => setField('cuisine', e.target.value)}
                placeholder="e.g. North Indian, Bakery"
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.cuisine && <p className="text-xs text-lc-danger mt-1">{errors.cuisine}</p>}
            </div>

            <div className="sm:col-span-2">
              <span className="block text-sm font-medium text-lc-ink mb-2">Dietary type *</span>
              <div className="flex gap-3">
                {['veg', 'non-veg'].map((dt) => (
                  <button
                    key={dt}
                    type="button"
                    onClick={() => setField('dietaryType', dt)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium cursor-pointer ${
                      form.dietaryType === dt
                        ? 'border-lc-orange bg-lc-orange-soft text-lc-orange-dark font-bold'
                        : 'border-[rgba(37,37,37,0.14)] bg-white text-lc-ink'
                    }`}
                  >
                    <DietaryMarker type={dt} showLabel />
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <span className="block text-sm font-medium text-lc-ink">
                Allergen disclosure (select all that apply)
              </span>
              <div className="flex flex-wrap gap-2">
                {COMMON_ALLERGENS.map((allergen) => {
                  const active = form.allergens.includes(allergen);
                  return (
                    <button
                      key={allergen}
                      type="button"
                      onClick={() => toggleAllergen(allergen)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                        active
                          ? 'bg-[#FEF6E6] border-lc-warning text-lc-warning font-bold'
                          : 'bg-white border-[rgba(37,37,37,0.14)] text-lc-ink'
                      }`}
                    >
                      {allergen}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                aria-label="Other allergens"
                value={form.customAllergen}
                onChange={(e) => setField('customAllergen', e.target.value)}
                placeholder="Any other allergen? (optional)"
                className="w-full sm:w-80 h-10 px-3 rounded-xl border border-[rgba(37,37,37,0.14)] bg-white text-xs"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Food Imagery */}
        <section className="lc-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-lc-ink">2. Food photo</h2>
              <p className="text-xs text-lc-muted">
                Choose a demo kitchen photo or upload an image file from your device.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-lc-orange-soft text-lc-orange-dark hover:bg-[#ffe3ca] cursor-pointer">
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              Upload photo
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {FOOD_IMAGE_PRESETS.slice(0, 6).map((img) => {
              const selected = form.imageUrl === img.url;
              return (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setField('imageUrl', img.url)}
                  className={`group rounded-xl overflow-hidden border-2 transition-all text-left cursor-pointer ${
                    selected
                      ? 'border-lc-orange ring-2 ring-lc-orange/30'
                      : 'border-transparent hover:border-[rgba(37,37,37,0.2)]'
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.label}
                    className="w-full aspect-square object-cover"
                  />
                </button>
              );
            })}
          </div>
          {errors.imageUrl && <p className="text-xs text-lc-danger">{errors.imageUrl}</p>}
        </section>

        {/* Section 3: Pricing & Quantity */}
        <section className="lc-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-lc-ink">3. Pricing &amp; stock</h2>
            {previewDiscount && (
              <span className="px-2.5 py-1 rounded-full bg-lc-orange text-white text-xs font-bold">
                {previewDiscount}% below ref. menu price
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="orig-price" className="block text-sm font-medium text-lc-ink mb-1">
                Reference menu price (₹) *
              </label>
              <input
                id="orig-price"
                type="number"
                min="1"
                value={form.originalPrice}
                onChange={(e) => setField('originalPrice', e.target.value)}
                placeholder="e.g. 180"
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.originalPrice && (
                <p className="text-xs text-lc-danger mt-1">{errors.originalPrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="lc-price" className="block text-sm font-medium text-lc-ink mb-1">
                LastCall price (₹) *
              </label>
              <input
                id="lc-price"
                type="number"
                min="1"
                value={form.lastCallPrice}
                onChange={(e) => setField('lastCallPrice', e.target.value)}
                placeholder="e.g. 89"
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.lastCallPrice && (
                <p className="text-xs text-lc-danger mt-1">{errors.lastCallPrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="qty-avail" className="block text-sm font-medium text-lc-ink mb-1">
                Portions available *
              </label>
              <input
                id="qty-avail"
                type="number"
                min="1"
                step="1"
                value={form.quantityAvailable}
                onChange={(e) => setField('quantityAvailable', e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.quantityAvailable && (
                <p className="text-xs text-lc-danger mt-1">{errors.quantityAvailable}</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 4: Partner-Entered Preparation, Pickup & Consume-by Times */}
        <section className="lc-card p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-lc-ink">
              4. Batch timing, pickup window &amp; handling
            </h2>
            <p className="text-xs text-lc-muted flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-lc-orange shrink-0" aria-hidden="true" />
              Partners must explicitly enter actual preparation, packing, and consume-by times.
              LastCall never auto-calculates or certifies safe consumption windows.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prep-at" className="block text-sm font-medium text-lc-ink mb-1">
                Preparation time *
              </label>
              <input
                id="prep-at"
                type="datetime-local"
                value={form.preparedAt}
                onChange={(e) => setField('preparedAt', e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.preparedAt && (
                <p className="text-xs text-lc-danger mt-1">{errors.preparedAt}</p>
              )}
            </div>

            <div>
              <label htmlFor="pack-at" className="block text-sm font-medium text-lc-ink mb-1">
                Packing time *
              </label>
              <input
                id="pack-at"
                type="datetime-local"
                value={form.packedAt}
                onChange={(e) => setField('packedAt', e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.packedAt && <p className="text-xs text-lc-danger mt-1">{errors.packedAt}</p>}
            </div>

            <div>
              <label htmlFor="pickup-start" className="block text-sm font-medium text-lc-ink mb-1">
                Pickup start *
              </label>
              <input
                id="pickup-start"
                type="datetime-local"
                value={form.pickupStart}
                onChange={(e) => setField('pickupStart', e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.pickupStart && (
                <p className="text-xs text-lc-danger mt-1">{errors.pickupStart}</p>
              )}
            </div>

            <div>
              <label htmlFor="pickup-end" className="block text-sm font-medium text-lc-ink mb-1">
                Pickup end *
              </label>
              <input
                id="pickup-end"
                type="datetime-local"
                value={form.pickupEnd}
                onChange={(e) => setField('pickupEnd', e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.pickupEnd && (
                <p className="text-xs text-lc-danger mt-1">{errors.pickupEnd}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="consume-by" className="block text-sm font-medium text-lc-ink mb-1">
                Partner-confirmed consume-by deadline *
              </label>
              <input
                id="consume-by"
                type="datetime-local"
                value={form.consumeBy}
                onChange={(e) => setField('consumeBy', e.target.value)}
                className="w-full sm:w-1/2 h-11 px-3 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.consumeBy && (
                <p className="text-xs text-lc-danger mt-1">{errors.consumeBy}</p>
              )}
            </div>

            <div>
              <label htmlFor="handling-inst" className="block text-sm font-medium text-lc-ink mb-1">
                Storage &amp; handling instructions *
              </label>
              <input
                id="handling-inst"
                type="text"
                value={form.handlingInstructions}
                onChange={(e) => setField('handlingInstructions', e.target.value)}
                placeholder="e.g. Keep sealed; reheat thoroughly before eating."
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.handlingInstructions && (
                <p className="text-xs text-lc-danger mt-1">{errors.handlingInstructions}</p>
              )}
            </div>

            <div>
              <label htmlFor="pickup-inst" className="block text-sm font-medium text-lc-ink mb-1">
                Pickup counter instructions *
              </label>
              <input
                id="pickup-inst"
                type="text"
                value={form.pickupInstructions}
                onChange={(e) => setField('pickupInstructions', e.target.value)}
                placeholder="e.g. Express Takeaway Counter #2"
                className="w-full h-11 px-3.5 rounded-xl border border-[rgba(37,37,37,0.16)] bg-white text-sm"
              />
              {errors.pickupInstructions && (
                <p className="text-xs text-lc-danger mt-1">{errors.pickupInstructions}</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 5: Food-safety attestation */}
        <section className="lc-card p-5 sm:p-6 space-y-4 border-[#ffd4ae] bg-lc-orange-soft/35">
          <div className="flex items-start gap-2.5 text-xs text-lc-ink/85">
            <ShieldAlert
              className="w-5 h-5 text-lc-orange-dark shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              <strong>Prohibited inventory:</strong> Never list food that has been served to a
              table/customer, returned, left uncovered/exposed, or held outside applicable
              temperature and hygiene requirements. The restaurant partner bears full responsibility
              for compliance and accurate listing data.
            </p>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-white border border-[rgba(37,37,37,0.12)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.safetyConfirmed}
              onChange={(e) => setField('safetyConfirmed', e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#FC8019] shrink-0"
            />
            <span className="text-sm text-lc-ink leading-snug">
              I confirm this listing is eligible unserved surplus food and has been handled, packed,
              and stored in accordance with applicable food-safety requirements.
            </span>
          </label>
          {errors.safetyConfirmed && (
            <p className="text-xs text-lc-danger font-medium">{errors.safetyConfirmed}</p>
          )}
          {errors.form && <p className="text-xs text-lc-danger font-medium">{errors.form}</p>}

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Link
              to="/partner/listings"
              className="inline-flex items-center justify-center h-11 px-5 rounded-xl border border-[rgba(37,37,37,0.14)] bg-white text-sm font-medium text-lc-ink hover:bg-black/5"
            >
              Cancel
            </Link>
            <Button
              type="submit"
              size="lg"
              loading={submitting}
              disabled={activeRestaurant?.status !== 'approved'}
            >
              Publish surplus listing
            </Button>
          </div>
        </section>
      </form>
    </div>
  );
}
