export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type PartType = 'head' | 'body' | 'arm' | 'leg' | 'core' | 'tool';

export type MissionType = 'transport' | 'cleaning' | 'rescue' | 'combat';

export type CommandStyle = 'brief' | 'polite' | 'tactical' | 'soothing';

export type PersonalityType = 'disciplined' | 'friendly' | 'aggressive' | 'cautious' | 'creative';

export type MemoryTendency = 'efficiency' | 'safety' | 'precision' | 'speed' | 'endurance';

export type VoiceTone = 'neutral' | 'warm' | 'sharp' | 'calm' | 'authoritative';

export interface Part {
  id: string;
  name: string;
  type: PartType;
  rarity: Rarity;
  weight: number;
  energy: number;
  skillSlots: number;
  compatibility: PartType[];
  setBonus: string | null;
  durability: number;
  maxDurability: number;
  description: string;
  icon: string;
}

export interface Robot {
  id: string;
  name: string;
  parts: Record<PartType, Part | null>;
  totalWeight: number;
  totalEnergy: number;
  totalSkillSlots: number;
  durability: number;
  maxDurability: number;
  repairCount: number;
  isOverloaded: boolean;
  compatibilityIssues: string[];
  activeSetBonuses: string[];
  createdAt: number;
  fatigue: number;
  personality: PersonalityType;
  memoryTendency: MemoryTendency;
}

export interface Mission {
  id: string;
  name: string;
  type: MissionType;
  difficulty: number;
  requirements: {
    weight?: number;
    energy?: number;
    skillSlots?: number;
    durability?: number;
    partTypes?: PartType[];
  };
  rewards: {
    credits: number;
    materials: number;
    blindBox?: Rarity;
  };
  description: string;
  icon: string;
}

export interface MissionRecord {
  id: string;
  robotId: string;
  robotName: string;
  missionId: string;
  missionName: string;
  success: boolean;
  adaptability: number;
  rewards: { credits: number; materials: number };
  durabilityLoss: number;
  completedAt: number;
  commandStyle?: CommandStyle;
  commandEffectiveness?: number;
  fatigueGain?: number;
}

export interface CommandTemplate {
  id: string;
  name: string;
  style: CommandStyle;
  text: string;
  tone: VoiceTone;
  description: string;
  tags: string[];
  isCustom?: boolean;
  usageCount: number;
  createdAt: number;
}

export interface VoiceProfile {
  id: string;
  robotId: string;
  pitch: number;
  speed: number;
  tone: VoiceTone;
  accent: string;
  formality: number;
}

export interface AdaptabilityResult {
  overall: number;
  personalityMatch: number;
  memoryMatch: number;
  missionMatch: number;
  efficiencyBoost: number;
  fatigueReduction: number;
}

export interface CommandFeedback {
  id: string;
  commandTemplateId: string;
  commandName: string;
  style: CommandStyle;
  robotId: string;
  robotName: string;
  missionType: MissionType;
  missionId: string;
  missionName: string;
  personality: PersonalityType;
  memoryTendency: MemoryTendency;
  effectiveness: number;
  efficiencyBoost: number;
  fatigueGain: number;
  success: boolean;
  comment?: string;
  createdAt: number;
}

export interface CommandUsageRecord {
  id: string;
  commandTemplateId: string;
  commandName: string;
  style: CommandStyle;
  robotId: string;
  robotName: string;
  missionType: MissionType;
  effectiveness: number;
  usedAt: number;
}

export interface RepairRecord {
  id: string;
  robotId: string;
  robotName: string;
  materialCost: number;
  success: boolean;
  durabilityRestored: number;
  repairedAt: number;
}

export interface AssemblyPlan {
  id: string;
  name: string;
  parts: Record<PartType, Part | null>;
  savedAt: number;
}

export interface RarityConfig {
  name: string;
  probability: number;
  color: string;
  bgColor: string;
  glowColor: string;
}

export interface SetBonusConfig {
  name: string;
  description: string;
  requiredParts: number;
  effects: {
    weightBonus?: number;
    energyBonus?: number;
    skillBonus?: number;
    durabilityBonus?: number;
  };
}

export interface OverloadRules {
  threshold: number;
  durabilityPenalty: number;
  performancePenalty: number;
}

export interface RepairRules {
  baseSuccessRate: number;
  degradeRate: number;
  maxRepairs: number;
  materialCostPerPoint: number;
}

export interface MissionWeights {
  weight: number;
  energy: number;
  skillSlots: number;
  durability: number;
}

export interface CommandStyleConfig {
  name: string;
  description: string;
  color: string;
  icon: string;
}

export interface PersonalityConfig {
  name: string;
  description: string;
  preferredStyles: CommandStyle[];
  dislikedStyles: CommandStyle[];
  efficiencyMultiplier: number;
  fatigueMultiplier: number;
}

export interface MemoryTendencyConfig {
  name: string;
  description: string;
  preferredStyles: CommandStyle[];
  dislikedStyles: CommandStyle[];
  efficiencyMultiplier: number;
  fatigueMultiplier: number;
}

export interface MissionStyleCompatibility {
  preferredStyles: CommandStyle[];
  dislikedStyles: CommandStyle[];
  efficiencyMultiplier: number;
  fatigueMultiplier: number;
}

export interface CommandSystemConfig {
  baseEfficiencyRange: { min: number; max: number };
  baseFatigueRange: { min: number; max: number };
  maxFatigue: number;
  fatigueRecoveryPerRest: number;
  personalityWeight: number;
  memoryWeight: number;
  missionWeight: number;
  styleMatchBonus: number;
  styleMismatchPenalty: number;
}

export interface GameConfig {
  rarities: Record<Rarity, RarityConfig>;
  setBonuses: Record<string, SetBonusConfig>;
  overloadRules: OverloadRules;
  repairRules: RepairRules;
  missionWeights: Record<MissionType, MissionWeights>;
  recyclingRates: Record<Rarity, number>;
  commandStyles: Record<CommandStyle, CommandStyleConfig>;
  personalities: Record<PersonalityType, PersonalityConfig>;
  memoryTendencies: Record<MemoryTendency, MemoryTendencyConfig>;
  missionStyleCompat: Record<MissionType, MissionStyleCompatibility>;
  commandSystem: CommandSystemConfig;
}

export interface GameState {
  parts: Part[];
  robots: Robot[];
  credits: number;
  materials: number;
  missionRecords: MissionRecord[];
  repairRecords: RepairRecord[];
  assemblyPlans: AssemblyPlan[];
  config: GameConfig;
  selectedParts: Record<PartType, Part | null>;
  commandTemplates: CommandTemplate[];
  voiceProfiles: VoiceProfile[];
  commandFeedbacks: CommandFeedback[];
  commandUsageRecords: CommandUsageRecord[];
}

export interface GameActions {
  addPart: (part: Part) => void;
  removePart: (partId: string) => void;
  updatePart: (partId: string, updates: Partial<Part>) => void;
  addRobot: (robot: Robot) => void;
  removeRobot: (robotId: string) => void;
  updateRobot: (robotId: string, updates: Partial<Robot>) => void;
  addCredits: (amount: number) => void;
  spendCredits: (amount: number) => boolean;
  addMaterials: (amount: number) => void;
  spendMaterials: (amount: number) => boolean;
  addMissionRecord: (record: MissionRecord) => void;
  addRepairRecord: (record: RepairRecord) => void;
  addAssemblyPlan: (plan: AssemblyPlan) => void;
  removeAssemblyPlan: (planId: string) => void;
  updateConfig: (config: Partial<GameConfig>) => void;
  resetConfig: () => void;
  setSelectedPart: (slot: PartType, part: Part | null) => void;
  clearSelectedParts: () => void;
  recyclePart: (partId: string) => void;
  repairRobot: (robotId: string) => { success: boolean; cost: number; restored: number };
  executeMission: (robotId: string, missionId: string, commandStyle?: CommandStyle, commandTemplateId?: string) => MissionRecord;
  calculateRobotStats: (parts: Record<PartType, Part | null>) => {
    totalWeight: number;
    totalEnergy: number;
    totalSkillSlots: number;
    maxDurability: number;
    isOverloaded: boolean;
    compatibilityIssues: string[];
    activeSetBonuses: string[];
  };
  calculateAdaptability: (robot: Robot, mission: Mission) => number;
  generateRandomPart: (minRarity?: Rarity) => Part;
  openBlindBox: (type: Rarity, free?: boolean) => Part[];
  loadFromStorage: () => void;
  resetGame: () => void;
  addCommandTemplate: (template: Omit<CommandTemplate, 'id' | 'usageCount' | 'createdAt'>) => CommandTemplate;
  removeCommandTemplate: (templateId: string) => void;
  updateCommandTemplate: (templateId: string, updates: Partial<CommandTemplate>) => void;
  incrementCommandUsage: (templateId: string) => void;
  addVoiceProfile: (profile: Omit<VoiceProfile, 'id'>) => VoiceProfile;
  removeVoiceProfile: (profileId: string) => void;
  updateVoiceProfile: (profileId: string, updates: Partial<VoiceProfile>) => void;
  addCommandFeedback: (feedback: Omit<CommandFeedback, 'id' | 'createdAt'>) => CommandFeedback;
  addCommandUsageRecord: (record: Omit<CommandUsageRecord, 'id' | 'usedAt'>) => CommandUsageRecord;
  calculateCommandAdaptability: (robot: Robot, mission: Mission, commandStyle: CommandStyle) => AdaptabilityResult;
  calculateFatigueGain: (robot: Robot, mission: Mission, commandEffectiveness: number) => number;
  recoverRobotFatigue: (robotId: string, amount?: number) => void;
  setRobotPersonality: (robotId: string, personality: PersonalityType) => void;
  setRobotMemoryTendency: (robotId: string, memory: MemoryTendency) => void;
}

export type Store = GameState & GameActions;
