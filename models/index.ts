import mongoose, { Schema } from 'mongoose';

/**
 * Complete MongoDB / Mongoose Models for AirCare AI
 * Includes proper indexes, validation, and timestamps.
 */

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    city: { type: String, default: 'New Delhi', index: true },
  },
  { timestamps: true }
);

const LifestyleProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    city: { type: String, required: true },
    lat: { type: Number, required: true },
    lon: { type: Number, required: true },
    familySize: { type: Number, default: 3, min: 1, max: 20 },
    homeType: {
      type: String,
      enum: ['apartment', 'independent_house', 'shared_housing'],
      default: 'apartment',
    },
    roomAreaSqFt: { type: Number, default: 240 },
    commuteMethod: { type: String, default: 'car_petrol' },
    dailyCommuteKm: { type: Number, default: 12 },
    workSchedule: { type: String, default: '09:00 AM - 06:00 PM' },
    outdoorExerciseHabit: {
      type: String,
      enum: ['morning', 'evening', 'flexible', 'indoor_only'],
      default: 'morning',
    },
    budgetTier: { type: String, enum: ['low', 'medium', 'advanced'], default: 'medium' },
    transportPreferences: [{ type: String }],
    indoorEquipment: [{ type: String }],
    householdNotes: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

const FamilyProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    members: [
      {
        category: { type: String, enum: ['children', 'adults', 'older_adults'], required: true },
        count: { type: Number, required: true, min: 0 },
        sensitiveToSmog: { type: Boolean, default: false },
        outdoorSchedule: { type: String },
      },
    ],
  },
  { timestamps: true }
);

const AirQualityRecordSchema = new Schema(
  {
    city: { type: String, required: true, index: true },
    lat: { type: Number, required: true },
    lon: { type: Number, required: true },
    indianAqi: { type: Number, required: true },
    usAqi: { type: Number, required: true },
    category: { type: String, required: true },
    pollutants: {
      pm25: Number,
      pm10: Number,
      no2: Number,
      o3: Number,
      co: Number,
      so2: Number,
    },
    source: { type: String, required: true },
    isObserved: { type: Boolean, default: true },
    recordedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

const RecommendationSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    city: { type: String, required: true },
    title: { type: String, required: true },
    action: { type: String, required: true },
    howItHelps: { type: String, required: true },
    measurableImpact: { type: String, required: true },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'High' },
    aqiAtCreation: { type: Number },
  },
  { timestamps: true }
);

const RoutineActivitySchema = new Schema(
  {
    routineId: { type: Schema.Types.ObjectId, ref: 'DailyRoutine', index: true },
    time: { type: String, required: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    expectedAqi: { type: Number, required: true },
    recommendation: { type: String, required: true },
    whyItMatters: { type: String },
    measurableBenefit: { type: String },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const DailyRoutineSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    city: { type: String, required: true },
    summary: { type: String },
    bestOutdoorWindow: { type: String },
    bestVentilationWindow: { type: String },
    streakDays: { type: Number, default: 1 },
    activities: [RoutineActivitySchema],
  },
  { timestamps: true }
);

const ImpactRecordSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true },
    activityType: {
      type: String,
      enum: ['commute_switch', 'carpool', 'energy_saving', 'clean_air_habit'],
      required: true,
    },
    title: { type: String, required: true },
    baselineMode: { type: String, required: true },
    alternativeMode: { type: String, required: true },
    distanceKm: { type: Number, required: true, min: 0 },
    baselineCo2Grams: { type: Number, required: true },
    actualCo2Grams: { type: Number, required: true },
    avoidedCo2Grams: { type: Number, required: true },
    exposureReductionPercent: { type: Number, default: 0 },
    methodologyNote: { type: String, required: true },
  },
  { timestamps: true }
);

const CommunitySchema = new Schema(
  {
    title: { type: String, required: true },
    neighborhood: { type: String, required: true },
    city: { type: String, required: true, index: true },
    category: { type: String, enum: ['transit', 'carpool', 'indoor_air', 'awareness'], required: true },
    participantsCount: { type: Number, default: 1 },
    targetMetric: { type: String, required: true },
    currentProgressPercent: { type: Number, default: 0 },
    privacyLevel: { type: String, enum: ['neighborhood_only', 'city_aggregate'], default: 'neighborhood_only' },
    description: { type: String, required: true },
  },
  { timestamps: true }
);

const CommunityMemberSchema = new Schema(
  {
    communityId: { type: Schema.Types.ObjectId, ref: 'Community', required: true, index: true },
    userId: { type: String, required: true, index: true },
    displayAlias: { type: String, required: true }, // Protects precise household identity
    pointsContributed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const NotificationSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ['severe_pollution', 'forecast_deterioration', 'level_change', 'routine_reminder', 'community'],
      required: true,
    },
    severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
    title: { type: String, required: true },
    message: { type: String, required: true },
    city: { type: String, required: true },
    aqiValue: { type: Number },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const MessageSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    structuredData: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const ConversationSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, default: 'Environmental Consultation' },
    city: { type: String, default: 'New Delhi' },
  },
  { timestamps: true }
);

const APIIntegrationSchema = new Schema(
  {
    connectorId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ['air_quality', 'weather', 'geocoding', 'official_monitoring'],
      required: true,
    },
    baseUrl: { type: String, required: true },
    docsUrl: { type: String, required: true },
    requiresKey: { type: Boolean, default: false },
    envKeyName: { type: String },
    enabled: { type: Boolean, default: true },
    approvedByAdmin: { type: Boolean, default: true },
    trustScore: { type: Number, default: 95 },
    rateLimitPerMinute: { type: Number, default: 60 },
  },
  { timestamps: true }
);

const APIRequestLogSchema = new Schema(
  {
    connectorId: { type: String, required: true, index: true },
    endpoint: { type: String, required: true },
    status: { type: Number, required: true },
    latencyMs: { type: Number, required: true },
    cached: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const LifestyleProfileModel =
  mongoose.models.LifestyleProfile || mongoose.model('LifestyleProfile', LifestyleProfileSchema);
export const FamilyProfileModel =
  mongoose.models.FamilyProfile || mongoose.model('FamilyProfile', FamilyProfileSchema);
export const AirQualityRecordModel =
  mongoose.models.AirQualityRecord || mongoose.model('AirQualityRecord', AirQualityRecordSchema);
export const RecommendationModel =
  mongoose.models.Recommendation || mongoose.model('Recommendation', RecommendationSchema);
export const DailyRoutineModel =
  mongoose.models.DailyRoutine || mongoose.model('DailyRoutine', DailyRoutineSchema);
export const RoutineActivityModel =
  mongoose.models.RoutineActivity || mongoose.model('RoutineActivity', RoutineActivitySchema);
export const ImpactRecordModel =
  mongoose.models.ImpactRecord || mongoose.model('ImpactRecord', ImpactRecordSchema);
export const CommunityModel =
  mongoose.models.Community || mongoose.model('Community', CommunitySchema);
export const CommunityMemberModel =
  mongoose.models.CommunityMember || mongoose.model('CommunityMember', CommunityMemberSchema);
export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
export const ConversationModel =
  mongoose.models.Conversation || mongoose.model('Conversation', ConversationSchema);
export const MessageModel =
  mongoose.models.Message || mongoose.model('Message', MessageSchema);
export const APIIntegrationModel =
  mongoose.models.APIIntegration || mongoose.model('APIIntegration', APIIntegrationSchema);
export const APIRequestLogModel =
  mongoose.models.APIRequestLog || mongoose.model('APIRequestLog', APIRequestLogSchema);
