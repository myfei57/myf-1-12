import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Store,
  Part,
  PartType,
  Rarity,
  Robot,
  MissionRecord,
  RepairRecord,
  AssemblyPlan,
  GameConfig,
  CommandTemplate,
  VoiceProfile,
  CommandFeedback,
  CommandUsageRecord,
  CommandStyle,
  PersonalityType,
  MemoryTendency,
} from '../types';
import {
  DEFAULT_CONFIG,
  MISSIONS,
  INITIAL_CREDITS,
  INITIAL_MATERIALS,
  BLIND_BOX_PRICES,
  DEFAULT_COMMAND_TEMPLATES,
} from '../data/defaultConfig';
import {
  generateId,
  generateRandomPart,
  calculateRobotStats as calcStats,
  calculateAdaptability as calcAdapt,
  calculateCommandAdaptability as calcCommandAdapt,
  calculateFatigueGain as calcFatigueGain,
  clamp,
  getRandomPersonality,
  getRandomMemoryTendency,
} from '../utils/helpers';

const EMPTY_SELECTED_PARTS: Record<PartType, Part | null> = {
  head: null,
  body: null,
  arm: null,
  leg: null,
  core: null,
  tool: null,
};

export const useGameStore = create<Store>()(
  persist(
    (set, get) => ({
      parts: [],
      robots: [],
      credits: INITIAL_CREDITS,
      materials: INITIAL_MATERIALS,
      missionRecords: [],
      repairRecords: [],
      assemblyPlans: [],
      config: DEFAULT_CONFIG,
      selectedParts: { ...EMPTY_SELECTED_PARTS },
      commandTemplates: DEFAULT_COMMAND_TEMPLATES.map(t => ({ ...t, id: generateId() })),
      voiceProfiles: [],
      commandFeedbacks: [],
      commandUsageRecords: [],

      addPart: (part) => set((state) => ({ parts: [...state.parts, part] })),

      removePart: (partId) =>
        set((state) => ({
          parts: state.parts.filter((p) => p.id !== partId),
        })),

      updatePart: (partId, updates) =>
        set((state) => ({
          parts: state.parts.map((p) =>
            p.id === partId ? { ...p, ...updates } : p
          ),
        })),

      addRobot: (robot) => set((state) => ({ robots: [...state.robots, robot] })),

      removeRobot: (robotId) =>
        set((state) => ({
          robots: state.robots.filter((r) => r.id !== robotId),
        })),

      updateRobot: (robotId, updates) =>
        set((state) => ({
          robots: state.robots.map((r) =>
            r.id === robotId ? { ...r, ...updates } : r
          ),
        })),

      addCredits: (amount) =>
        set((state) => ({ credits: state.credits + amount })),

      spendCredits: (amount) => {
        const state = get();
        if (state.credits >= amount) {
          set({ credits: state.credits - amount });
          return true;
        }
        return false;
      },

      addMaterials: (amount) =>
        set((state) => ({ materials: state.materials + amount })),

      spendMaterials: (amount) => {
        const state = get();
        if (state.materials >= amount) {
          set({ materials: state.materials - amount });
          return true;
        }
        return false;
      },

      addMissionRecord: (record) =>
        set((state) => ({ missionRecords: [...state.missionRecords, record] })),

      addRepairRecord: (record) =>
        set((state) => ({ repairRecords: [...state.repairRecords, record] })),

      addAssemblyPlan: (plan) =>
        set((state) => ({ assemblyPlans: [...state.assemblyPlans, plan] })),

      removeAssemblyPlan: (planId) =>
        set((state) => ({
          assemblyPlans: state.assemblyPlans.filter((p) => p.id !== planId),
        })),

      updateConfig: (newConfig) =>
        set((state) => ({
          config: { ...state.config, ...newConfig },
        })),

      resetConfig: () => set({ config: DEFAULT_CONFIG }),

      setSelectedPart: (slot, part) =>
        set((state) => ({
          selectedParts: {
            ...state.selectedParts,
            [slot]: part,
          },
        })),

      clearSelectedParts: () => set({ selectedParts: { ...EMPTY_SELECTED_PARTS } }),

      recyclePart: (partId) => {
        const state = get();
        const part = state.parts.find((p) => p.id === partId);
        if (!part) return;

        const recycleRate = state.config.recyclingRates[part.rarity];
        const materialsGained = Math.floor(part.maxDurability * recycleRate);

        set((s) => ({
          parts: s.parts.filter((p) => p.id !== partId),
          materials: s.materials + materialsGained,
        }));
      },

      repairRobot: (robotId) => {
        const state = get();
        const robot = state.robots.find((r) => r.id === robotId);
        if (!robot) return { success: false, cost: 0, restored: 0 };

        const { repairRules } = state.config;
        
        if (robot.repairCount >= repairRules.maxRepairs) {
          return { success: false, cost: 0, restored: 0 };
        }

        const durabilityNeeded = robot.maxDurability - robot.durability;
        const cost = durabilityNeeded * repairRules.materialCostPerPoint;

        if (!state.spendMaterials(cost)) {
          return { success: false, cost, restored: 0 };
        }

        const successRate = clamp(
          repairRules.baseSuccessRate - robot.repairCount * repairRules.degradeRate,
          0.1,
          repairRules.baseSuccessRate
        );
        const success = Math.random() < successRate;

        let restored = 0;
        if (success) {
          restored = durabilityNeeded;
          state.updateRobot(robotId, {
            durability: robot.maxDurability,
            repairCount: robot.repairCount + 1,
          });
        } else {
          state.updateRobot(robotId, {
            repairCount: robot.repairCount + 1,
          });
        }

        const record: RepairRecord = {
          id: generateId(),
          robotId: robot.id,
          robotName: robot.name,
          materialCost: cost,
          success,
          durabilityRestored: restored,
          repairedAt: Date.now(),
        };
        state.addRepairRecord(record);

        return { success, cost, restored };
      },

      executeMission: (robotId, missionId, commandStyle, commandTemplateId) => {
        const state = get();
        const robot = state.robots.find((r) => r.id === robotId);
        const mission = MISSIONS.find((m) => m.id === missionId);

        if (!robot || !mission) {
          throw new Error('Robot or mission not found');
        }

        let commandEffectiveness = 100;
        let fatigueGain = 0;
        let adjustedAdaptability = state.calculateAdaptability(robot, mission);

        if (commandStyle) {
          const commandAdapt = state.calculateCommandAdaptability(robot, mission, commandStyle);
          commandEffectiveness = commandAdapt.overall;

          const efficiencyRatio = (100 + commandAdapt.efficiencyBoost) / 100;
          adjustedAdaptability = clamp(
            Math.round(adjustedAdaptability * efficiencyRatio),
            5,
            100
          );

          fatigueGain = state.calculateFatigueGain(robot, mission, commandEffectiveness);
          const newFatigue = clamp(
            robot.fatigue + fatigueGain,
            0,
            state.config.commandSystem.maxFatigue
          );
          state.updateRobot(robotId, { fatigue: newFatigue });

          if (commandTemplateId) {
            state.incrementCommandUsage(commandTemplateId);
            const template = state.commandTemplates.find(t => t.id === commandTemplateId);
            if (template) {
              state.addCommandUsageRecord({
                commandTemplateId,
                commandName: template.name,
                style: commandStyle,
                robotId: robot.id,
                robotName: robot.name,
                missionType: mission.type,
                effectiveness: commandEffectiveness,
              });
            }
          }
        }

        const fatiguePenalty = (robot.fatigue / state.config.commandSystem.maxFatigue) * 15;
        adjustedAdaptability = clamp(adjustedAdaptability - fatiguePenalty, 5, 100);

        const successChance = clamp(adjustedAdaptability / 100, 0.1, 0.95);
        const success = Math.random() < successChance;

        let durabilityLoss = Math.floor(mission.difficulty * 5 * Math.random() + 5);
        if (robot.isOverloaded) {
          durabilityLoss += state.config.overloadRules.durabilityPenalty;
        }

        const newDurability = clamp(robot.durability - durabilityLoss, 0, robot.maxDurability);
        state.updateRobot(robotId, { durability: newDurability });

        let rewards = { credits: 0, materials: 0 };
        if (success) {
          const rewardMultiplier = adjustedAdaptability / 100;
          rewards = {
            credits: Math.round(mission.rewards.credits * rewardMultiplier),
            materials: Math.round(mission.rewards.materials * rewardMultiplier),
          };
          state.addCredits(rewards.credits);
          state.addMaterials(rewards.materials);

          if (mission.rewards.blindBox) {
            const bonusParts = state.openBlindBox(mission.rewards.blindBox, true);
            bonusParts.forEach((p) => state.addPart(p));
          }
        }

        if (commandStyle) {
          state.addCommandFeedback({
            commandTemplateId: commandTemplateId || generateId(),
            commandName: commandTemplateId
              ? state.commandTemplates.find(t => t.id === commandTemplateId)?.name || '自定义指令'
              : state.config.commandStyles[commandStyle].name,
            style: commandStyle,
            robotId: robot.id,
            robotName: robot.name,
            missionType: mission.type,
            missionId: mission.id,
            missionName: mission.name,
            personality: robot.personality,
            memoryTendency: robot.memoryTendency,
            effectiveness: commandEffectiveness,
            efficiencyBoost: commandStyle
              ? state.calculateCommandAdaptability(robot, mission, commandStyle).efficiencyBoost
              : 0,
            fatigueGain,
            success,
          });
        }

        const record: MissionRecord = {
          id: generateId(),
          robotId: robot.id,
          robotName: robot.name,
          missionId: mission.id,
          missionName: mission.name,
          success,
          adaptability: adjustedAdaptability,
          rewards,
          durabilityLoss,
          completedAt: Date.now(),
          commandStyle,
          commandEffectiveness: commandStyle ? commandEffectiveness : undefined,
          fatigueGain: commandStyle ? fatigueGain : undefined,
        };
        state.addMissionRecord(record);

        return record;
      },

      calculateRobotStats: (parts) => {
        const state = get();
        return calcStats(parts, state.config);
      },

      calculateAdaptability: (robot, mission) => {
        const state = get();
        return calcAdapt(robot, mission, state.config);
      },

      generateRandomPart: (minRarity) => {
        const state = get();
        return generateRandomPart(state.config, minRarity);
      },

      openBlindBox: (type, free = false) => {
        const state = get();
        const price = BLIND_BOX_PRICES[type];

        if (!free && !state.spendCredits(price)) {
          return [];
        }

        const parts: Part[] = [];
        const count = type === 'legendary' ? 5 : type === 'epic' ? 4 : type === 'rare' ? 3 : 2;

        for (let i = 0; i < count; i++) {
          const part = generateRandomPart(state.config, type);
          parts.push(part);
        }

        return parts;
      },

      loadFromStorage: () => {},

      resetGame: () =>
        set({
          parts: [],
          robots: [],
          credits: INITIAL_CREDITS,
          materials: INITIAL_MATERIALS,
          missionRecords: [],
          repairRecords: [],
          assemblyPlans: [],
          selectedParts: { ...EMPTY_SELECTED_PARTS },
          commandTemplates: DEFAULT_COMMAND_TEMPLATES.map(t => ({ ...t, id: generateId() })),
          voiceProfiles: [],
          commandFeedbacks: [],
          commandUsageRecords: [],
        }),

      addCommandTemplate: (template) => {
        const newTemplate: CommandTemplate = {
          ...template,
          id: generateId(),
          usageCount: 0,
          createdAt: Date.now(),
        };
        set((state) => ({ commandTemplates: [...state.commandTemplates, newTemplate] }));
        return newTemplate;
      },

      removeCommandTemplate: (templateId) =>
        set((state) => ({
          commandTemplates: state.commandTemplates.filter((t) => t.id !== templateId),
        })),

      updateCommandTemplate: (templateId, updates) =>
        set((state) => ({
          commandTemplates: state.commandTemplates.map((t) =>
            t.id === templateId ? { ...t, ...updates } : t
          ),
        })),

      incrementCommandUsage: (templateId) =>
        set((state) => ({
          commandTemplates: state.commandTemplates.map((t) =>
            t.id === templateId ? { ...t, usageCount: t.usageCount + 1 } : t
          ),
        })),

      addVoiceProfile: (profile) => {
        const newProfile: VoiceProfile = {
          ...profile,
          id: generateId(),
        };
        set((state) => ({ voiceProfiles: [...state.voiceProfiles, newProfile] }));
        return newProfile;
      },

      removeVoiceProfile: (profileId) =>
        set((state) => ({
          voiceProfiles: state.voiceProfiles.filter((p) => p.id !== profileId),
        })),

      updateVoiceProfile: (profileId, updates) =>
        set((state) => ({
          voiceProfiles: state.voiceProfiles.map((p) =>
            p.id === profileId ? { ...p, ...updates } : p
          ),
        })),

      addCommandFeedback: (feedback) => {
        const newFeedback: CommandFeedback = {
          ...feedback,
          id: generateId(),
          createdAt: Date.now(),
        };
        set((state) => ({ commandFeedbacks: [...state.commandFeedbacks, newFeedback] }));
        return newFeedback;
      },

      addCommandUsageRecord: (record) => {
        const newRecord: CommandUsageRecord = {
          ...record,
          id: generateId(),
          usedAt: Date.now(),
        };
        set((state) => ({
          commandUsageRecords: [...state.commandUsageRecords, newRecord],
        }));
        return newRecord;
      },

      calculateCommandAdaptability: (robot, mission, commandStyle) => {
        const state = get();
        return calcCommandAdapt(robot, mission, commandStyle, state.config);
      },

      calculateFatigueGain: (robot, mission, commandEffectiveness) => {
        const state = get();
        return calcFatigueGain(robot, mission, commandEffectiveness, state.config);
      },

      recoverRobotFatigue: (robotId, amount) => {
        const state = get();
        const robot = state.robots.find((r) => r.id === robotId);
        if (!robot) return;

        const recoveryAmount = amount ?? state.config.commandSystem.fatigueRecoveryPerRest;
        const newFatigue = clamp(
          robot.fatigue - recoveryAmount,
          0,
          state.config.commandSystem.maxFatigue
        );
        state.updateRobot(robotId, { fatigue: newFatigue });
      },

      setRobotPersonality: (robotId, personality) => {
        get().updateRobot(robotId, { personality });
      },

      setRobotMemoryTendency: (robotId, memory) => {
        get().updateRobot(robotId, { memoryTendency: memory });
      },
    }),
    {
      name: 'robot-workshop-storage',
      partialize: (state) => ({
        parts: state.parts,
        robots: state.robots,
        credits: state.credits,
        materials: state.materials,
        missionRecords: state.missionRecords,
        repairRecords: state.repairRecords,
        assemblyPlans: state.assemblyPlans,
        config: state.config,
        commandTemplates: state.commandTemplates,
        voiceProfiles: state.voiceProfiles,
        commandFeedbacks: state.commandFeedbacks,
        commandUsageRecords: state.commandUsageRecords,
      }),
    }
  )
);
