import Joi from 'joi'

export function validateBody<T>(schema: Joi.ObjectSchema) {
  return (body: unknown): { error?: Joi.ValidationError; value?: T } => {
    return schema.validate(body, { abortEarly: false })
  }
}

export const orderSchema = Joi.object({
  name:         Joi.string().min(2).max(100).required(),
  email:        Joi.string().email().required(),
  phone:        Joi.string().min(7).max(30).required(),
  product:      Joi.string().required(),
  duration:     Joi.number().valid(1, 3, 6, 12).required(),
  total:        Joi.number().positive().required(),
  currency:     Joi.string().valid('INR','USD','AED','GBP','AUD','SGD','CAD','EUR','MYR','QAR','SAR','KWD').required(),
  referralCode: Joi.string().max(20).allow('').optional(),
})

export const upiSchema = Joi.object({
  orderId:   Joi.string().max(128).required(),
  // Must match the email on the stored order, so knowing an order ID
  // alone is not enough to attach a UTR to someone else's order.
  email:     Joi.string().email().max(254).required(),
  utrNumber: Joi.string().pattern(/^\d{12}$/).required(),
})

export const leadSchema = Joi.object({
  name:     Joi.string().min(2).max(100).required(),
  email:    Joi.string().email().max(254).allow('').optional(),
  phone:    Joi.string().min(7).max(30).allow('').optional(),
  whatsapp: Joi.string().min(7).max(30).allow('').optional(),
  service:  Joi.string().max(100).allow('').optional(),
  source:   Joi.string().max(50).allow('').optional(),
  notes:    Joi.string().max(1000).allow('').optional(),
})

export const clientSchema = Joi.object({
  name:         Joi.string().min(2).max(100).required(),
  whatsapp:     Joi.string().min(7).max(20).required(),
  contact:      Joi.string().optional(),
  service:      Joi.string().required(),
  plan:         Joi.string().required(),
  charge:       Joi.number().min(0).required(),
  cost:         Joi.number().min(0).required(),
  source:       Joi.string().valid('Instagram','WhatsApp','Referral','Website','Word of Mouth').required(),
  referralCode: Joi.string().optional().allow(''),
})

export const ticketSchema = Joi.object({
  uid:     Joi.string().required(),
  name:    Joi.string().required(),
  email:   Joi.string().email().required(),
  message: Joi.string().min(5).max(1000).required(),
})

export const activateSchema = Joi.object({
  orderId:     Joi.string().required(),
  credentials: Joi.string().min(5).required(),
})

export const renewSchema = Joi.object({
  clientId:  Joi.string().required(),
  newExpiry: Joi.string().isoDate().required(),
  charge:    Joi.number().min(0).required(),
})

// Cart checkout: orders already exist (created pending at step 1) and one
// PayPal capture covers all of them. Product/duration/total per item are
// read back from those orders server-side, never trusted from the client.
export const paypalCartConfirmSchema = Joi.object({
  paypalOrderId: Joi.string().required(),
  orderIds:      Joi.array().items(Joi.string().min(1).max(128)).min(1).max(20).unique().required(),
  // Name/email are only cross-checked against the stored orders, and cart
  // step 1 accepted them with looser checks, so do not reject a paid
  // capture here over formatting the checkout already accepted.
  name:          Joi.string().min(1).max(100).required(),
  email:         Joi.string().min(3).max(254).required(),
  phone:         Joi.string().max(30).allow('').default(''),
  total:         Joi.number().positive().required(),
  currency:      Joi.string().valid('INR','USD','AED','GBP','AUD','SGD','CAD','EUR','MYR','QAR','SAR','KWD').required(),
})

export const paypalConfirmSchema = Joi.object({
  paypalOrderId: Joi.string().required(),
  name:          Joi.string().min(2).max(100).required(),
  email:         Joi.string().email().required(),
  phone:         Joi.string().min(7).max(20).allow('').default(''),
  product:       Joi.string().required(),
  duration:      Joi.number().valid(1, 3, 6, 12).required(),
  total:         Joi.number().positive().required(),
  currency:      Joi.string().valid('INR','USD','AED','GBP','AUD','SGD','CAD','EUR','MYR','QAR','SAR','KWD').required(),
})
