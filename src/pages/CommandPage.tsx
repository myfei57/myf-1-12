import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  BookOpen,
  BarChart3,
  ClipboardList,
  Clock,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  Search,
  Zap,
  Heart,
  Target,
  Sparkles,
  ShieldCheck,
  Smile,
  Flame,
  Lightbulb,
  AlertTriangle,
  Battery,
  Gauge,
  Crosshair,
  Package,
  Truck,
  Users,
  Swords,
  TrendingUp,
  TrendingDown,
  Minus,
  Save,
  Filter,
} from 'lucide-react';
import { PageContainer } from '../components/PageContainer';
import { StatBar } from '../components/StatBar';
import { Modal } from '../components/Modal';
import { useGameStore } from '../store/useGameStore';
import { MISSIONS, PERSONALITY_OPTIONS, MEMORY_OPTIONS } from '../data/defaultConfig';
import {
  formatDate,
  getCommandStyleColorClass,
  getCommandStyleBgClass,
  getCommandStyleBorderClass,
} from '../utils/helpers';
import type {
  CommandStyle,
  CommandTemplate,
  VoiceTone,
  PersonalityType,
  MemoryTendency,
  MissionType,
  AdaptabilityResult,
} from '../types';

type TabType = 'library' | 'adaptability' | 'feedback' | 'recent';

const STYLES: CommandStyle[] = ['brief', 'polite', 'tactical', 'soothing'];
const TONES: VoiceTone[] = ['neutral', 'warm', 'sharp', 'calm', 'authoritative'];

const commandStyleIcons: Record<CommandStyle, typeof Zap> = {
  brief: Zap,
  polite: Heart,
  tactical: Target,
  soothing: Sparkles,
};

const missionIcons: Record<MissionType, typeof Package> = {
  transport: Truck,
  cleaning: Sparkles,
  rescue: Users,
  combat: Swords,
};

const TONE_NAMES: Record<VoiceTone, string> = {
  neutral: '中性',
  warm: '温暖',
  sharp: '锐利',
  calm: '冷静',
  authoritative: '权威',
};

const MISSION_TYPE_NAMES: Record<MissionType, string> = {
  transport: '运输',
  cleaning: '清洁',
  rescue: '救援',
  combat: '战斗',
};

export function CommandPage() {
  const [activeTab, setActiveTab] = useState<TabType>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStyle, setFilterStyle] = useState<CommandStyle | 'all'>('all');

  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CommandTemplate | null>(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    style: 'brief' as CommandStyle,
    text: '',
    tone: 'neutral' as VoiceTone,
    description: '',
    tags: '',
  });

  const [adaptMission, setAdaptMission] = useState<MissionType | null>(null);
  const [adaptPersonality, setAdaptPersonality] = useState<PersonalityType>('disciplined');
  const [adaptMemory, setAdaptMemory] = useState<MemoryTendency>('efficiency');

  const config = useGameStore((s) => s.config);
  const robots = useGameStore((s) => s.robots);
  const commandTemplates = useGameStore((s) => s.commandTemplates);
  const commandFeedbacks = useGameStore((s) => s.commandFeedbacks);
  const commandUsageRecords = useGameStore((s) => s.commandUsageRecords);
  const calculateCommandAdaptability = useGameStore((s) => s.calculateCommandAdaptability);
  const addCommandTemplate = useGameStore((s) => s.addCommandTemplate);
  const updateCommandTemplate = useGameStore((s) => s.updateCommandTemplate);
  const removeCommandTemplate = useGameStore((s) => s.removeCommandTemplate);

  const filteredTemplates = useMemo(() => {
    return commandTemplates.filter((tpl) => {
      const matchSearch =
        tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tpl.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchStyle = filterStyle === 'all' || tpl.style === filterStyle;
      return matchSearch && matchStyle;
    });
  }, [commandTemplates, searchQuery, filterStyle]);

  const templatesByStyle = useMemo(() => {
    const result: Record<CommandStyle, CommandTemplate[]> = {
      brief: [], polite: [], tactical: [], soothing: [],
    };
    for (const tpl of commandTemplates) {
      result[tpl.style].push(tpl);
    }
    return result;
  }, [commandTemplates]);

  const adaptabilityResults: Record<CommandStyle, AdaptabilityResult> | null = useMemo(() => {
    const demoMission = MISSIONS.find(m => m.type === (adaptMission || 'transport'));
    if (!demoMission || robots.length === 0) {
      const dummyRobot = {
        id: 'dummy',
        personality: adaptPersonality,
        memoryTendency: adaptMemory,
      } as any;
      const result = {} as Record<CommandStyle, AdaptabilityResult>;
      for (const style of STYLES) {
        const personalityCfg = config.personalities[adaptPersonality];
        const memoryCfg = config.memoryTendencies[adaptMemory];
        const missionCompat = config.missionStyleCompat[adaptMission || 'transport'];
        const { styleMatchBonus, styleMismatchPenalty } = config.commandSystem;

        const pMatch = personalityCfg.preferredStyles.includes(style)
          ? 50 + styleMatchBonus
          : personalityCfg.dislikedStyles.includes(style)
          ? 50 - styleMismatchPenalty
          : 50;
        const mMatch = memoryCfg.preferredStyles.includes(style)
          ? 50 + styleMatchBonus
          : memoryCfg.dislikedStyles.includes(style)
          ? 50 - styleMismatchPenalty
          : 50;
        const msMatch = missionCompat.preferredStyles.includes(style)
          ? 50 + styleMatchBonus
          : missionCompat.dislikedStyles.includes(style)
          ? 50 - styleMismatchPenalty
          : 50;

        const { personalityWeight, memoryWeight, missionWeight } = config.commandSystem;
        const overall = Math.round(pMatch * personalityWeight + mMatch * memoryWeight + msMatch * missionWeight);

        const effMul = (personalityCfg.efficiencyMultiplier * personalityWeight +
          memoryCfg.efficiencyMultiplier * memoryWeight +
          missionCompat.efficiencyMultiplier * missionWeight);
        const fatMul = (personalityCfg.fatigueMultiplier * personalityWeight +
          memoryCfg.fatigueMultiplier * memoryWeight +
          missionCompat.fatigueMultiplier * missionWeight);

        result[style] = {
          overall,
          personalityMatch: Math.min(100, Math.max(0, pMatch)),
          memoryMatch: Math.min(100, Math.max(0, mMatch)),
          missionMatch: Math.min(100, Math.max(0, msMatch)),
          efficiencyBoost: Math.min(50, Math.max(-30, Math.round(100 * (effMul - 1) + (overall - 50) * 0.3))),
          fatigueReduction: Math.min(50, Math.max(-30, Math.round(100 * (1 - fatMul) + (overall - 50) * 0.2))),
        };
      }
      return result;
    }

    const result = {} as Record<CommandStyle, AdaptabilityResult>;
    for (const style of STYLES) {
      result[style] = calculateCommandAdaptability(robots[0], demoMission, style);
    }
    return result;
  }, [adaptPersonality, adaptMemory, adaptMission, robots, calculateCommandAdaptability, config]);

  const feedbackStats = useMemo(() => {
    const total = commandFeedbacks.length;
    const successCount = commandFeedbacks.filter(f => f.success).length;
    const avgEffectiveness = total > 0
      ? commandFeedbacks.reduce((sum, f) => sum + f.effectiveness, 0) / total
      : 0;
    const avgEfficiency = total > 0
      ? commandFeedbacks.reduce((sum, f) => sum + f.efficiencyBoost, 0) / total
      : 0;
    const avgFatigue = total > 0
      ? commandFeedbacks.reduce((sum, f) => sum + f.fatigueGain, 0) / total
      : 0;

    const byStyle: Record<CommandStyle, { count: number; avgEff: number; successRate: number }> = {
      brief: { count: 0, avgEff: 0, successRate: 0 },
      polite: { count: 0, avgEff: 0, successRate: 0 },
      tactical: { count: 0, avgEff: 0, successRate: 0 },
      soothing: { count: 0, avgEff: 0, successRate: 0 },
    };

    for (const fb of commandFeedbacks) {
      const s = byStyle[fb.style];
      s.count++;
      s.avgEff += fb.effectiveness;
      if (fb.success) s.successRate++;
    }
    for (const style of STYLES) {
      if (byStyle[style].count > 0) {
        byStyle[style].avgEff /= byStyle[style].count;
        byStyle[style].successRate = (byStyle[style].successRate / byStyle[style].count) * 100;
      }
    }

    return { total, successCount, avgEffectiveness, avgEfficiency, avgFatigue, byStyle };
  }, [commandFeedbacks]);

  const recentUsage = useMemo(() => {
    return [...commandUsageRecords].reverse().slice(0, 20);
  }, [commandUsageRecords]);

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm({
      name: '',
      style: 'brief',
      text: '',
      tone: 'neutral',
      description: '',
      tags: '',
    });
    setShowTemplateModal(true);
  };

  const openEditTemplate = (tpl: CommandTemplate) => {
    setEditingTemplate(tpl);
    setTemplateForm({
      name: tpl.name,
      style: tpl.style,
      text: tpl.text,
      tone: tpl.tone,
      description: tpl.description,
      tags: tpl.tags.join(', '),
    });
    setShowTemplateModal(true);
  };

  const handleSaveTemplate = () => {
    if (!templateForm.name.trim() || !templateForm.text.trim()) return;

    const data = {
      name: templateForm.name.trim(),
      style: templateForm.style,
      text: templateForm.text.trim(),
      tone: templateForm.tone,
      description: templateForm.description.trim(),
      tags: templateForm.tags.split(',').map(t => t.trim()).filter(Boolean),
      isCustom: true,
    };

    if (editingTemplate) {
      updateCommandTemplate(editingTemplate.id, data);
    } else {
      addCommandTemplate(data);
    }

    setShowTemplateModal(false);
  };

  const handleDeleteTemplate = (id: string) => {
    if (confirm('确定要删除此指令模板吗？')) {
      removeCommandTemplate(id);
    }
  };

  const getPersonalityIcon = (icon: string) => {
    switch (icon) {
      case 'ShieldCheck': return ShieldCheck;
      case 'Smile': return Smile;
      case 'Flame': return Flame;
      case 'AlertTriangle': return AlertTriangle;
      default: return Lightbulb;
    }
  };

  const getMemoryIcon = (icon: string) => {
    switch (icon) {
      case 'Gauge': return Gauge;
      case 'Shield': return ShieldCheck;
      case 'Crosshair': return Crosshair;
      case 'Zap': return Zap;
      default: return Battery;
    }
  };

  const tabs: { key: TabType; label: string; icon: typeof BookOpen }[] = [
    { key: 'library', label: '指令库', icon: BookOpen },
    { key: 'adaptability', label: '适配评分', icon: BarChart3 },
    { key: 'feedback', label: '反馈日志', icon: ClipboardList },
    { key: 'recent', label: '最近使用', icon: Clock },
  ];

  return (
    <PageContainer
      title="指令语言系统"
      subtitle={`指令库: ${commandTemplates.length} | 反馈记录: ${commandFeedbacks.length}`}
      actions={
        activeTab === 'library' ? (
          <button onClick={openCreateTemplate} className="btn btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            新增指令
          </button>
        ) : null
      }
    >
      <div className="mb-6">
        <div className="flex flex-wrap gap-2 p-1 bg-background-secondary rounded-xl w-fit">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  isActive
                    ? 'bg-neon-blue/20 text-neon-blue shadow-neon-blue'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-display">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'library' && (
            <div className="space-y-6">
              <div className="card p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜索指令名称、内容或标签..."
                      className="input pl-10"
                    />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => setFilterStyle('all')}
                      className={`px-3 py-2 rounded-lg text-sm transition-all flex items-center gap-1 ${
                        filterStyle === 'all'
                          ? 'bg-white/10 text-white'
                          : 'bg-background-tertiary text-white/60 hover:bg-background-tertiary/80'
                      }`}
                    >
                      <Filter className="w-3.5 h-3.5" /> 全部
                    </button>
                    {STYLES.map((style) => {
                      const Icon = commandStyleIcons[style];
                      return (
                        <button
                          key={style}
                          onClick={() => setFilterStyle(filterStyle === style ? 'all' : style)}
                          className={`px-3 py-2 rounded-lg text-sm transition-all flex items-center gap-1 ${
                            filterStyle === style
                              ? getCommandStyleBgClass(style) + ' ' + getCommandStyleColorClass(style)
                              : 'bg-background-tertiary text-white/60 hover:bg-background-tertiary/80'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" /> {config.commandStyles[style].name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {STYLES.map((style) => {
                  const styleCfg = config.commandStyles[style];
                  const Icon = commandStyleIcons[style];
                  const list = filterStyle === 'all' || filterStyle === style
                    ? filteredTemplates.filter(t => t.style === style)
                    : [];
                  if (filterStyle !== 'all' && filterStyle !== style) return null;

                  return (
                    <div key={style} className="card p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <div className={`p-2 rounded-lg ${getCommandStyleBgClass(style)}`}>
                            <Icon className={`w-5 h-5 ${getCommandStyleColorClass(style)}`} />
                          </div>
                          <div>
                            <h3 className={`font-display font-bold ${getCommandStyleColorClass(style)}`}>
                              {styleCfg.name}
                            </h3>
                            <p className="text-xs text-white/40">{styleCfg.description}</p>
                          </div>
                        </div>
                        <span className="text-xs text-white/50 font-mono">
                          {list.length} 条指令
                        </span>
                      </div>

                      {list.length === 0 ? (
                        <div className="text-center py-6 text-white/30">
                          <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">暂无该风格的指令</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {list.map((tpl) => (
                            <div
                              key={tpl.id}
                              className={`p-3 rounded-lg border bg-background-tertiary/50 hover:bg-background-tertiary transition-all ${getCommandStyleBorderClass(style)}`}
                            >
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-bold text-white text-sm truncate flex items-center gap-1">
                                    {tpl.name}
                                    {tpl.isCustom && (
                                      <span className="text-[9px] px-1 py-0.5 rounded bg-neon-blue/20 text-neon-blue">自定义</span>
                                    )}
                                  </h4>
                                </div>
                                <div className="flex gap-1 ml-2 flex-shrink-0">
                                  <button
                                    onClick={() => openEditTemplate(tpl)}
                                    className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-neon-blue transition-colors"
                                    title="编辑"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTemplate(tpl.id)}
                                    className="p-1 rounded hover:bg-white/10 text-white/50 hover:text-neon-red transition-colors"
                                    title="删除"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <p className="text-xs text-white/70 mb-2 line-clamp-2">
                                {tpl.text}
                              </p>
                              {tpl.description && (
                                <p className="text-[10px] text-white/40 mb-2 line-clamp-1">
                                  {tpl.description}
                                </p>
                              )}
                              <div className="flex items-center justify-between">
                                <div className="flex flex-wrap gap-1">
                                  {tpl.tags.slice(0, 3).map((tag, i) => (
                                    <span
                                      key={i}
                                      className="text-[9px] px-1.5 py-0.5 rounded bg-white/5 text-white/50"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                                <span className="text-[10px] text-white/30 font-mono">
                                  使用 {tpl.usageCount} 次
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'adaptability' && (
            <div className="space-y-6">
              <div className="card p-4">
                <h3 className="font-display font-bold text-neon-blue mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  适配评分模拟器
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div>
                    <label className="block text-sm text-white/70 mb-2">任务类型</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['transport', 'cleaning', 'rescue', 'combat'] as MissionType[]).map((mt) => {
                        const Icon = missionIcons[mt];
                        const isActive = (adaptMission || 'transport') === mt;
                        return (
                          <button
                            key={mt}
                            onClick={() => setAdaptMission(mt)}
                            className={`p-2 rounded-lg border transition-all text-center ${
                              isActive
                                ? 'border-neon-blue bg-neon-blue/10'
                                : 'border-border-subtle bg-background-tertiary hover:border-white/30'
                            }`}
                          >
                            <Icon className={`w-5 h-5 mx-auto mb-1 ${isActive ? 'text-neon-blue' : 'text-white/50'}`} />
                            <p className={`text-[10px] ${isActive ? 'text-neon-blue' : 'text-white/60'}`}>
                              {MISSION_TYPE_NAMES[mt]}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-2">性格类型</label>
                    <div className="grid grid-cols-5 gap-2">
                      {PERSONALITY_OPTIONS.map((opt) => {
                        const Icon = getPersonalityIcon(opt.icon);
                        const isActive = adaptPersonality === opt.value;
                        return (
                          <button
                            key={opt.value}
                            onClick={() => setAdaptPersonality(opt.value)}
                            className={`p-2 rounded-lg border transition-all text-center ${
                              isActive
                                ? 'border-neon-orange bg-neon-orange/10'
                                : 'border-border-subtle bg-background-tertiary hover:border-white/30'
                            }`}
                          >
                            <Icon className={`w-4 h-4 mx-auto mb-1 ${isActive ? 'text-neon-orange' : 'text-white/50'}`} />
                            <p className={`text-[9px] ${isActive ? 'text-neon-orange font-bold' : 'text-white/60'}`}>
                              {opt.label}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-white/40 mt-1">
                      {config.personalities[adaptPersonality].description}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm text-white/70 mb-2">记忆倾向</label>
                    <div className="grid grid-cols-5 gap-2">
                      {MEMORY_OPTIONS.map((opt) => {
                        const Icon = getMemoryIcon(opt.icon);
                        const isActive = adaptMemory === opt.value;
                        return (
                          <button
                            key={opt.value}
                            onClick={() => setAdaptMemory(opt.value)}
                            className={`p-2 rounded-lg border transition-all text-center ${
                              isActive
                                ? 'border-neon-cyan bg-neon-cyan/10'
                                : 'border-border-subtle bg-background-tertiary hover:border-white/30'
                            }`}
                          >
                            <Icon className={`w-4 h-4 mx-auto mb-1 ${isActive ? 'text-neon-cyan' : 'text-white/50'}`} />
                            <p className={`text-[9px] ${isActive ? 'text-neon-cyan font-bold' : 'text-white/60'}`}>
                              {opt.label}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-white/40 mt-1">
                      {config.memoryTendencies[adaptMemory].description}
                    </p>
                  </div>
                </div>

                {adaptabilityResults && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {STYLES.map((style) => {
                      const styleCfg = config.commandStyles[style];
                      const Icon = commandStyleIcons[style];
                      const adapt = adaptabilityResults[style];
                      const isBest = Math.max(...STYLES.map(s => adaptabilityResults[s].overall)) === adapt.overall;

                      return (
                        <div
                          key={style}
                          className={`p-4 rounded-xl border-2 transition-all ${
                            isBest
                              ? getCommandStyleBorderClass(style) + ' shadow-lg'
                              : 'border-border-subtle'
                          } ${getCommandStyleBgClass(style)}`}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <Icon className={`w-5 h-5 ${getCommandStyleColorClass(style)}`} />
                              <span className={`font-bold ${getCommandStyleColorClass(style)}`}>
                                {styleCfg.name}
                              </span>
                            </div>
                            {isBest && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-neon-orange/30 text-neon-orange font-bold">
                                推荐
                              </span>
                            )}
                          </div>

                          <div className="text-center mb-3">
                            <p className={`text-3xl font-mono font-bold ${getCommandStyleColorClass(style)}`}>
                              {adapt.overall}
                              <span className="text-lg text-white/40">%</span>
                            </p>
                            <p className="text-[10px] text-white/40">综合适配度</p>
                          </div>

                          <div className="space-y-2 mb-3">
                            <div>
                              <div className="flex items-center justify-between text-[10px] mb-0.5">
                                <span className="text-white/50">性格匹配</span>
                                <span className="font-mono text-neon-orange">{adapt.personalityMatch}%</span>
                              </div>
                              <StatBar label="" value={adapt.personalityMatch} max={100} color="orange" size="sm" showValue={false} />
                            </div>
                            <div>
                              <div className="flex items-center justify-between text-[10px] mb-0.5">
                                <span className="text-white/50">记忆匹配</span>
                                <span className="font-mono text-neon-cyan">{adapt.memoryMatch}%</span>
                              </div>
                              <StatBar label="" value={adapt.memoryMatch} max={100} color="green" size="sm" showValue={false} />
                            </div>
                            <div>
                              <div className="flex items-center justify-between text-[10px] mb-0.5">
                                <span className="text-white/50">任务匹配</span>
                                <span className="font-mono text-neon-red">{adapt.missionMatch}%</span>
                              </div>
                              <StatBar label="" value={adapt.missionMatch} max={100} color="red" size="sm" showValue={false} />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                            <div className="text-center">
                              <p className="text-[9px] text-white/40 mb-0.5">效率</p>
                              <p className={`text-sm font-mono font-bold flex items-center justify-center gap-0.5 ${
                                adapt.efficiencyBoost > 0 ? 'text-neon-green' :
                                adapt.efficiencyBoost < 0 ? 'text-neon-red' : 'text-white/50'
                              }`}>
                                {adapt.efficiencyBoost > 0 ? <TrendingUp className="w-3 h-3" /> :
                                 adapt.efficiencyBoost < 0 ? <TrendingDown className="w-3 h-3" /> :
                                 <Minus className="w-3 h-3" />}
                                {adapt.efficiencyBoost > 0 ? '+' : ''}{adapt.efficiencyBoost}%
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-[9px] text-white/40 mb-0.5">疲劳</p>
                              <p className={`text-sm font-mono font-bold flex items-center justify-center gap-0.5 ${
                                adapt.fatigueReduction > 0 ? 'text-neon-cyan' :
                                adapt.fatigueReduction < 0 ? 'text-neon-orange' : 'text-white/50'
                              }`}>
                                {adapt.fatigueReduction > 0 ? <TrendingDown className="w-3 h-3" /> :
                                 adapt.fatigueReduction < 0 ? <TrendingUp className="w-3 h-3" /> :
                                 <Minus className="w-3 h-3" />}
                                {adapt.fatigueReduction > 0 ? '−' : '+'}
                                {Math.abs(adapt.fatigueReduction)}%
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {feedbackStats.total > 0 && (
                <div className="card p-4">
                  <h3 className="font-display font-bold text-neon-purple mb-4 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    历史统计
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="p-4 rounded-lg bg-background-tertiary text-center">
                      <p className="text-3xl font-mono font-bold text-white">{feedbackStats.total}</p>
                      <p className="text-xs text-white/50 mt-1">总使用次数</p>
                    </div>
                    <div className="p-4 rounded-lg bg-background-tertiary text-center">
                      <p className="text-3xl font-mono font-bold text-neon-green">
                        {feedbackStats.total > 0 ? Math.round((feedbackStats.successCount / feedbackStats.total) * 100) : 0}%
                      </p>
                      <p className="text-xs text-white/50 mt-1">整体成功率</p>
                    </div>
                    <div className="p-4 rounded-lg bg-background-tertiary text-center">
                      <p className="text-3xl font-mono font-bold text-neon-blue">
                        {Math.round(feedbackStats.avgEffectiveness)}%
                      </p>
                      <p className="text-xs text-white/50 mt-1">平均指令效果</p>
                    </div>
                    <div className="p-4 rounded-lg bg-background-tertiary text-center">
                      <p className="text-3xl font-mono font-bold text-neon-orange">
                        +{Math.round(feedbackStats.avgEfficiency)}%
                      </p>
                      <p className="text-xs text-white/50 mt-1">平均效率提升</p>
                    </div>
                  </div>

                  <h4 className="text-sm font-bold text-white/70 mb-3">各风格表现</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {STYLES.map((style) => {
                      const stat = feedbackStats.byStyle[style];
                      const styleCfg = config.commandStyles[style];
                      const Icon = commandStyleIcons[style];
                      return (
                        <div key={style} className={`p-3 rounded-lg border ${getCommandStyleBorderClass(style)} bg-background-tertiary/50`}>
                          <div className="flex items-center gap-2 mb-2">
                            <Icon className={`w-4 h-4 ${getCommandStyleColorClass(style)}`} />
                            <span className={`text-sm font-bold ${getCommandStyleColorClass(style)}`}>
                              {styleCfg.name}
                            </span>
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                              <span className="text-white/50">使用</span>
                              <span className="font-mono text-white">{stat.count} 次</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-white/50">成功率</span>
                              <span className={`font-mono ${stat.successRate >= 70 ? 'text-neon-green' : stat.successRate >= 40 ? 'text-neon-orange' : 'text-neon-red'}`}>
                                {Math.round(stat.successRate)}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-white/50">平均效果</span>
                              <span className="font-mono text-neon-blue">{Math.round(stat.avgEff)}%</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="space-y-4">
              {commandFeedbacks.length === 0 ? (
                <div className="card p-12 text-center text-white/30">
                  <ClipboardList className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <h3 className="text-xl mb-2">暂无反馈日志</h3>
                  <p>执行任务并选择指令风格后，反馈记录将显示在此处</p>
                </div>
              ) : (
                [...commandFeedbacks].reverse().map((fb) => {
                  const styleCfg = config.commandStyles[fb.style];
                  const pInfo = PERSONALITY_OPTIONS.find(p => p.value === fb.personality);
                  const mInfo = MEMORY_OPTIONS.find(m => m.value === fb.memoryTendency);
                  const PIcons = getPersonalityIcon(pInfo?.icon || 'Lightbulb');
                  const MIcons = getMemoryIcon(mInfo?.icon || 'Battery');

                  return (
                    <div
                      key={fb.id}
                      className={`card p-4 ${fb.success ? 'border-neon-green/30' : 'border-neon-red/30'}`}
                    >
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div className="flex items-start gap-3 flex-1">
                          <div className={`p-2 rounded-lg flex-shrink-0 ${getCommandStyleBgClass(fb.style)}`}>
                            {fb.success ? (
                              <Check className={`w-5 h-5 ${getCommandStyleColorClass(fb.style)}`} />
                            ) : (
                              <X className={`w-5 h-5 ${getCommandStyleColorClass(fb.style)}`} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className={`font-bold ${getCommandStyleColorClass(fb.style)}`}>
                                {fb.commandName}
                              </span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${getCommandStyleBgClass(fb.style)} ${getCommandStyleColorClass(fb.style)}`}>
                                {styleCfg.name}
                              </span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                                fb.success ? 'bg-neon-green/20 text-neon-green' : 'bg-neon-red/20 text-neon-red'
                              }`}>
                                {fb.success ? '成功' : '失败'}
                              </span>
                            </div>
                            <p className="text-xs text-white/50 flex items-center gap-2 flex-wrap">
                              <span>{fb.robotName}</span>
                              <span>→</span>
                              <span>{fb.missionName}</span>
                              <span className="text-white/30">({MISSION_TYPE_NAMES[fb.missionType]})</span>
                            </p>
                          </div>
                          <span className="text-xs text-white/30 flex-shrink-0">
                            {formatDate(fb.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        <div className="p-2 rounded bg-background-tertiary/50">
                          <div className="flex items-center gap-1 text-[10px] text-white/40 mb-1">
                            <PIcons className="w-3 h-3 text-neon-orange" />
                            性格
                          </div>
                          <p className="text-sm font-bold text-neon-orange">{pInfo?.label}</p>
                        </div>
                        <div className="p-2 rounded bg-background-tertiary/50">
                          <div className="flex items-center gap-1 text-[10px] text-white/40 mb-1">
                            <MIcons className="w-3 h-3 text-neon-cyan" />
                            记忆
                          </div>
                          <p className="text-sm font-bold text-neon-cyan">{mInfo?.label}</p>
                        </div>
                        <div className="p-2 rounded bg-background-tertiary/50">
                          <div className="flex items-center gap-1 text-[10px] text-white/40 mb-1">
                            <BarChart3 className="w-3 h-3 text-neon-blue" />
                            效果
                          </div>
                          <p className="text-sm font-bold text-neon-blue">{fb.effectiveness}%</p>
                        </div>
                        <div className="p-2 rounded bg-background-tertiary/50">
                          <div className="flex items-center gap-1 text-[10px] text-white/40 mb-1">
                            <TrendingUp className="w-3 h-3 text-neon-green" />
                            效率
                          </div>
                          <p className={`text-sm font-bold ${
                            fb.efficiencyBoost > 0 ? 'text-neon-green' :
                            fb.efficiencyBoost < 0 ? 'text-neon-red' : 'text-white/70'
                          }`}>
                            {fb.efficiencyBoost > 0 ? '+' : ''}{fb.efficiencyBoost}%
                          </p>
                        </div>
                        <div className="p-2 rounded bg-background-tertiary/50">
                          <div className="flex items-center gap-1 text-[10px] text-white/40 mb-1">
                            <Battery className="w-3 h-3 text-neon-orange" />
                            疲劳
                          </div>
                          <p className="text-sm font-bold text-neon-orange">+{fb.fatigueGain}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'recent' && (
            <div className="space-y-4">
              {recentUsage.length === 0 ? (
                <div className="card p-12 text-center text-white/30">
                  <Clock className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <h3 className="text-xl mb-2">暂无使用记录</h3>
                  <p>执行任务并选择指令风格后，使用记录将显示在此处</p>
                </div>
              ) : (
                <div className="card p-4">
                  <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin">
                    {recentUsage.map((record, index) => {
                      const styleCfg = config.commandStyles[record.style];
                      return (
                        <motion.div
                          key={record.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.02 }}
                          className="flex items-center gap-4 p-3 rounded-lg bg-background-tertiary/50 hover:bg-background-tertiary transition-colors"
                        >
                          <span className="text-xs font-mono text-white/30 w-6 text-center">
                            #{recentUsage.length - index}
                          </span>
                          <div className={`p-2 rounded-lg ${getCommandStyleBgClass(record.style)}`}>
                            {(() => {
                              const Icon = commandStyleIcons[record.style];
                              return <Icon className={`w-4 h-4 ${getCommandStyleColorClass(record.style)}`} />;
                            })()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white truncate">{record.commandName}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded ${getCommandStyleBgClass(record.style)} ${getCommandStyleColorClass(record.style)}`}>
                                {styleCfg.name}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-white/50">
                                {MISSION_TYPE_NAMES[record.missionType]}
                              </span>
                            </div>
                            <p className="text-xs text-white/40 truncate">
                              {record.robotName}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className={`font-mono font-bold ${
                              record.effectiveness >= 70 ? 'text-neon-green' :
                              record.effectiveness >= 40 ? 'text-neon-orange' : 'text-neon-red'
                            }`}>
                              {record.effectiveness}%
                            </p>
                            <p className="text-[10px] text-white/30">{formatDate(record.usedAt)}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <Modal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        title={editingTemplate ? '编辑指令模板' : '新增指令模板'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 md:col-span-1">
              <label className="block text-sm text-white/70 mb-1">指令名称 *</label>
              <input
                type="text"
                value={templateForm.name}
                onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                placeholder="输入指令名称"
                className="input"
              />
            </div>
            <div>
              <label className="block text-sm text-white/70 mb-1">指令风格</label>
              <div className="grid grid-cols-4 gap-1">
                {STYLES.map((style) => {
                  const Icon = commandStyleIcons[style];
                  const isActive = templateForm.style === style;
                  return (
                    <button
                      key={style}
                      onClick={() => setTemplateForm({ ...templateForm, style })}
                      className={`p-2 rounded-lg border transition-all text-center ${
                        isActive
                          ? getCommandStyleBorderClass(style) + ' ' + getCommandStyleBgClass(style)
                          : 'border-border-subtle bg-background-tertiary hover:border-white/30'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mx-auto mb-1 ${isActive ? getCommandStyleColorClass(style) : 'text-white/50'}`} />
                      <p className={`text-[9px] ${isActive ? getCommandStyleColorClass(style) : 'text-white/60'}`}>
                        {config.commandStyles[style].name}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm text-white/70 mb-1">指令内容 *</label>
            <textarea
              value={templateForm.text}
              onChange={(e) => setTemplateForm({ ...templateForm, text: e.target.value })}
              placeholder="输入机器人会接收到的实际指令文本"
              rows={3}
              className="input resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-white/70 mb-1">声纹语气</label>
              <select
                value={templateForm.tone}
                onChange={(e) => setTemplateForm({ ...templateForm, tone: e.target.value as VoiceTone })}
                className="input"
              >
                {TONES.map((tone) => (
                  <option key={tone} value={tone}>{TONE_NAMES[tone]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-white/70 mb-1">标签（逗号分隔）</label>
              <input
                type="text"
                value={templateForm.tags}
                onChange={(e) => setTemplateForm({ ...templateForm, tags: e.target.value })}
                placeholder="例如：紧急, 日常, 战斗"
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-white/70 mb-1">描述说明</label>
            <textarea
              value={templateForm.description}
              onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })}
              placeholder="可选：描述该指令的适用场景"
              rows={2}
              className="input resize-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-border-subtle">
            <button onClick={() => setShowTemplateModal(false)} className="btn btn-ghost">
              取消
            </button>
            <button
              onClick={handleSaveTemplate}
              className="btn btn-primary"
              disabled={!templateForm.name.trim() || !templateForm.text.trim()}
            >
              <Save className="w-4 h-4 mr-2" />
              {editingTemplate ? '保存修改' : '创建指令'}
            </button>
          </div>
        </div>
      </Modal>
    </PageContainer>
  );
}
