import type { AccentTone, SkillBlueprintDTO } from "@/lib/types";

export interface ArchitectureLayerItem {
  num: number;
  title: string;
  subtopics: string[];
  detail: string;
  phaseKey: string;
  phaseKeys?: string[];
}

export interface ArchitectureTier {
  id: string;
  roman: string;
  label: string;
  color: AccentTone;
  layers: ArchitectureLayerItem[]; // Displayed top-to-bottom within each tier (highest num first, matching bottom-up engineering)
}

export interface MasterArchitectureData {
  eyebrow: string;
  title: string;
  subtitle: string;
  tiers: ArchitectureTier[]; // Ordered V -> IV -> III -> II -> I (top to bottom, with upward arrows between tiers)
}

export interface DomainConceptEntry {
  id: string;
  name: string;
  summary: string;
  phaseKey: string;
  defaultChecked?: boolean;
}

export interface DomainSubfield {
  id: string;
  name: string;
  concepts: DomainConceptEntry[];
}

export interface DomainGroup {
  id: string;
  name: string;
  icon:
    | "sigma"
    | "network"
    | "chart"
    | "brain"
    | "sparkles"
    | "cpu"
    | "database"
    | "bot"
    | "shield"
    | "code"
    | "layers"
    | "compass";
  color: AccentTone;
  subfields: DomainSubfield[];
}

export interface DomainExplorerData {
  title: string;
  domains: DomainGroup[];
}

/* ============================================================================
   1. AI & ML INFRASTRUCTURE — EXACT 5-TIER, 15-LAYER BOTTOM-UP ARCHITECTURE
      & 9-DOMAIN, 24-SUBFIELD HIERARCHICAL DOMAIN EXPLORER
   ============================================================================ */

const AI_ML_ARCHITECTURE: MasterArchitectureData = {
  eyebrow: "MASTER REFERENCE ARCHITECTURE · BOTTOM-UP ENGINEERING",
  title: "15-Layer AI Systems Stack — From Math Foundations to Autonomous Applications",
  subtitle:
    "Read bottom-up (Layer 1 → 15): each engineering tier compounds directly on the layers beneath it. Click any isometric layer to inspect its scope and jump to its linked syllabus phase.",
  tiers: [
    {
      id: "tier-5",
      roman: "V",
      label: "APPLICATION & INTELLIGENCE",
      color: "violet",
      layers: [
        {
          num: 15,
          title: "Industry & business applications",
          subtopics: ["Industrial AI", "Enterprise AI", "Scientific AI"],
          detail:
            "Verticalized production deployments solving domain-specific ROI problems across healthcare, finance, manufacturing, and scientific discovery.",
          phaseKey: "phase-7",
          phaseKeys: ["phase-6", "phase-7"],
        },
        {
          num: 14,
          title: "Intelligent products & autonomous systems",
          subtopics: ["Copilots", "Robotics", "Digital workers"],
          detail:
            "End-to-end human-in-the-loop copilots, embodied robotics, and bounded autonomous workers operating across real software environments.",
          phaseKey: "phase-7",
          phaseKeys: ["phase-7"],
        },
        {
          num: 13,
          title: "Agentic & multi-agent systems",
          subtopics: ["Planning", "Reasoning", "Coordination"],
          detail:
            "Goal decomposition, reflection loops, typed tool execution, trajectory evaluation, and multi-agent task delegation.",
          phaseKey: "phase-7",
          phaseKeys: ["phase-7"],
        },
      ],
    },
    {
      id: "tier-4",
      roman: "IV",
      label: "EXECUTION & ORCHESTRATION",
      color: "cobalt",
      layers: [
        {
          num: 12,
          title: "Harness & orchestration engineering",
          subtopics: ["Graphs", "Loops", "Workflows", "Guardrails"],
          detail:
            "Deterministic state machines, retry budgets, schema validation, safety guardrails, and observability traces governing AI execution.",
          phaseKey: "phase-7",
          phaseKeys: ["phase-6", "phase-7"],
        },
        {
          num: 11,
          title: "Knowledge & context engineering",
          subtopics: ["RAG", "Memory", "Retrieval", "Knowledge graphs"],
          detail:
            "Hybrid dense+BM25 retrieval, semantic chunking, rerankers, episodic/semantic memory compaction, and structured knowledge grounding.",
          phaseKey: "phase-6",
          phaseKeys: ["phase-6", "phase-7"],
        },
        {
          num: 10,
          title: "AI integration & application engineering",
          subtopics: ["APIs", "Tools", "MCP", "Software services"],
          detail:
            "Structured outputs, streaming UX, Model Context Protocol (MCP) tool servers, prompt versioning, and evaluation harnesses in CI.",
          phaseKey: "phase-6",
          phaseKeys: ["phase-6", "phase-7"],
        },
      ],
    },
    {
      id: "tier-3",
      roman: "III",
      label: "MODEL & COMPUTATION",
      color: "teal",
      layers: [
        {
          num: 9,
          title: "Inference & AI infrastructure",
          subtopics: ["Serving", "GPU kernels", "Distributed compute"],
          detail:
            "vLLM, PagedAttention, continuous batching, KV cache optimization, quantization (INT8/FP8/INT4), and latency/throughput budgeting.",
          phaseKey: "phase-6",
          phaseKeys: ["phase-5", "phase-6"],
        },
        {
          num: 8,
          title: "Model training & adaptation",
          subtopics: ["Pretraining", "Fine-tuning", "Alignment"],
          detail:
            "Scaling laws, mixed precision training, supervised fine-tuning (SFT), LoRA/QLoRA adapters, and RLHF/DPO/GRPO preference alignment.",
          phaseKey: "phase-5",
          phaseKeys: ["phase-5"],
        },
        {
          num: 7,
          title: "Generative AI & foundation models",
          subtopics: ["LLMs", "VLMs", "Diffusion", "Multimodal"],
          detail:
            "Autoregressive causal transformers, vision-language models, denoising diffusion probabilistic models, and unified multimodal tokens.",
          phaseKey: "phase-5",
          phaseKeys: ["phase-4", "phase-5"],
        },
        {
          num: 6,
          title: "Deep learning",
          subtopics: ["Neural networks", "Attention", "Representation"],
          detail:
            "Backpropagation, automatic differentiation, CNNs, residual networks, normalization, and scaled dot-product self-attention.",
          phaseKey: "phase-4",
          phaseKeys: ["phase-4"],
        },
        {
          num: 5,
          title: "Machine learning",
          subtopics: ["Statistical learning", "Prediction", "Discovery"],
          detail:
            "Supervised regression/classification, bias–variance tradeoff, gradient boosted trees (XGBoost/LightGBM), clustering, and RL foundations.",
          phaseKey: "phase-3",
          phaseKeys: ["phase-3"],
        },
      ],
    },
    {
      id: "tier-2",
      roman: "II",
      label: "DATA & REASONING",
      color: "amber",
      layers: [
        {
          num: 4,
          title: "Classical artificial intelligence",
          subtopics: ["Logic", "Search", "Planning", "Optimization"],
          detail:
            "State-space search (BFS, DFS, A*), adversarial Minimax, propositional & first-order logic, CSPs, and heuristic optimization.",
          phaseKey: "phase-1",
          phaseKeys: ["phase-1"],
        },
        {
          num: 3,
          title: "Data engineering & representation",
          subtopics: ["Acquisition", "Processing", "Storage"],
          detail:
            "Data ingestion pipelines, cleaning, feature stores, tokenization, vector embeddings, and lineage hygiene preventing data leakage.",
          phaseKey: "phase-3",
          phaseKeys: ["phase-3", "phase-6"],
        },
      ],
    },
    {
      id: "tier-1",
      roman: "I",
      label: "FOUNDATIONAL SYSTEMS",
      color: "slate",
      layers: [
        {
          num: 2,
          title: "Computer science & computing systems",
          subtopics: ["Hardware", "OS", "DSA", "Distributed systems"],
          detail:
            "Algorithms, complexity, memory hierarchy, GPU parallelism, concurrency, networking, and fault-tolerant distributed execution.",
          phaseKey: "phase-1",
          phaseKeys: ["phase-1", "phase-6"],
        },
        {
          num: 1,
          title: "Mathematical & scientific foundations",
          subtopics: ["Linear algebra", "Probability", "Calculus"],
          detail:
            "Vectors, matrix decompositions (SVD/PCA), multivariable gradients/Jacobians, Bayes' rule, distributions, and information entropy.",
          phaseKey: "phase-2",
          phaseKeys: ["phase-2"],
        },
      ],
    },
  ],
};

const AI_ML_DOMAIN_EXPLORER: DomainExplorerData = {
  title: "Domain explorer",
  domains: [
    {
      id: "math-foundations",
      name: "Mathematical & computational foundations",
      icon: "sigma",
      color: "slate",
      subfields: [
        {
          id: "linear-algebra-calc",
          name: "Linear algebra & multivariable calculus",
          concepts: [
            { id: "c-vectors", name: "Vector spaces & dot products", summary: "Geometric similarity, projections, norms, and matrix transformations powering embeddings.", phaseKey: "phase-2" },
            { id: "c-svd", name: "Eigenvalues, SVD & matrix decompositions", summary: "Factoring matrices for PCA dimensionality reduction, low-rank adaptation (LoRA), and stability.", phaseKey: "phase-2" },
            { id: "c-gradients", name: "Gradients, Jacobians & chain rule", summary: "Multivariable derivatives enabling exact backpropagation across deep computational graphs.", phaseKey: "phase-2" },
            { id: "c-opt", name: "Convex vs. non-convex optimization", summary: "SGD, momentum, AdamW, learning rate schedules, and navigating saddle points.", phaseKey: "phase-2" },
          ],
        },
        {
          id: "prob-info-theory",
          name: "Probability, statistics & information theory",
          concepts: [
            { id: "c-bayes", name: "Bayes' rule & conditional probability", summary: "Updating beliefs rigorously with evidence; foundation of probabilistic modeling and calibration.", phaseKey: "phase-2" },
            { id: "c-mle", name: "MLE vs. MAP estimation", summary: "Connecting likelihood maximization to MSE, cross-entropy, and L1/L2 regularization priors.", phaseKey: "phase-2" },
            { id: "c-entropy", name: "Entropy, KL divergence & cross-entropy", summary: "Quantifying uncertainty and distribution distance — the core training loss for modern LLMs.", phaseKey: "phase-2" },
            { id: "c-sampling", name: "Distributions & Monte Carlo sampling", summary: "Gaussian/categorical distributions, variance reduction, and stochastic inference.", phaseKey: "phase-2" },
          ],
        },
      ],
    },
    {
      id: "classical-ai",
      name: "Classical artificial intelligence",
      icon: "network",
      color: "amber",
      subfields: [
        {
          id: "search-planning",
          name: "State-space search & planning",
          concepts: [
            { id: "c-bfs-astar", name: "Uninformed & heuristic search (BFS, DFS, A*)", summary: "Exploring state graphs with admissible heuristics to guarantee optimal shortest paths.", phaseKey: "phase-1" },
            { id: "c-minimax", name: "Adversarial search, Minimax & Alpha-Beta", summary: "Modeling multi-agent games with pruning and Monte Carlo Tree Search (MCTS).", phaseKey: "phase-1" },
            { id: "c-csp", name: "Constraint satisfaction (CSP & AC-3)", summary: "Solving scheduling and allocation tasks using backtracking and arc consistency.", phaseKey: "phase-1" },
          ],
        },
        {
          id: "symbolic-logic",
          name: "Knowledge representation & logic",
          concepts: [
            { id: "c-prop-logic", name: "Propositional & first-order logic", summary: "Formal predicates, quantifiers, entailment, and sound deductive inference.", phaseKey: "phase-1" },
            { id: "c-resolution", name: "Model checking & resolution proofs", summary: "Automated theorem proving via conjunctive normal form and SAT solvers.", phaseKey: "phase-1" },
            { id: "c-kg", name: "Knowledge graphs & ontologies", summary: "Typed entity-relation schemas grounding structured reasoning and hybrid RAG.", phaseKey: "phase-1" },
          ],
        },
        {
          id: "probabilistic-reasoning",
          name: "Probabilistic graphical models",
          concepts: [
            { id: "c-bayes-net", name: "Bayesian networks & d-separation", summary: "Compact directed acyclic graphs factoring complex conditional independence.", phaseKey: "phase-1" },
            { id: "c-hmm", name: "Markov chains & Hidden Markov Models", summary: "Modeling temporal sequences with hidden states and Viterbi decoding.", phaseKey: "phase-1" },
          ],
        },
      ],
    },
    {
      id: "machine-learning",
      name: "Machine learning",
      icon: "chart",
      color: "cobalt",
      subfields: [
        {
          id: "supervised-learning",
          name: "Supervised learning",
          concepts: [
            { id: "c-regression", name: "Regression", summary: "Linear, polynomial, Ridge/Lasso regularized regression minimizing empirical loss.", phaseKey: "phase-3", defaultChecked: true },
            { id: "c-classification", name: "Classification", summary: "Logistic regression, SVMs, decision boundaries, calibration, and ROC/PR-AUC.", phaseKey: "phase-3" },
            { id: "c-ensemble", name: "Ensemble learning", summary: "Bagging, Random Forests, XGBoost, and LightGBM — state of the art for tabular data.", phaseKey: "phase-3" },
          ],
        },
        {
          id: "unsupervised-learning",
          name: "Unsupervised learning",
          concepts: [
            { id: "c-clustering", name: "Clustering (k-Means, HDBSCAN, GMMs)", summary: "Discovering latent groupings and anomaly boundaries in unlabeled datasets.", phaseKey: "phase-3" },
            { id: "c-dimred", name: "Dimensionality reduction (PCA, UMAP)", summary: "Compressing high-dimensional features while preserving variance or local topology.", phaseKey: "phase-3" },
            { id: "c-recommenders", name: "Recommender systems & matrix factorization", summary: "Collaborative filtering, two-tower retrieval, and ranking metrics (NDCG).", phaseKey: "phase-3" },
          ],
        },
        {
          id: "eval-generalization",
          name: "Evaluation & reinforcement learning",
          concepts: [
            { id: "c-bias-var", name: "Bias–variance tradeoff & cross-validation", summary: "Stratified k-fold CV, temporal splits, and strict data leakage prevention.", phaseKey: "phase-3" },
            { id: "c-rl-basics", name: "MDPs, Bellman equations & Q-learning", summary: "Sequential decision-making under delayed reward and exploration–exploitation tradeoffs.", phaseKey: "phase-3" },
          ],
        },
      ],
    },
    {
      id: "deep-learning",
      name: "Deep learning & neural architectures",
      icon: "brain",
      color: "violet",
      subfields: [
        {
          id: "core-nn",
          name: "Optimization & core neural blocks",
          concepts: [
            { id: "c-backprop", name: "Backpropagation & autograd engines", summary: "Reverse-mode automatic differentiation across dynamic tensor graphs.", phaseKey: "phase-4" },
            { id: "c-norm-init", name: "Initialization, LayerNorm & residual streams", summary: "He/Xavier scaling, skip connections, and RMSNorm stabilizing deep gradient flow.", phaseKey: "phase-4" },
            { id: "c-reg-dl", name: "Double descent, dropout & implicit bias", summary: "Why overparameterized neural networks generalize cleanly with SGD.", phaseKey: "phase-4" },
          ],
        },
        {
          id: "vision-seq",
          name: "Convolutional, graph & sequence models",
          concepts: [
            { id: "c-cnn", name: "CNNs, ResNets & Vision Transformers (ViT)", summary: "Spatial hierarchies, receptive fields, and patch-based visual attention.", phaseKey: "phase-4" },
            { id: "c-attention", name: "Multi-head self-attention & Transformers", summary: "Query/Key/Value projections, RoPE positional encodings, and parallel sequence mixing.", phaseKey: "phase-4" },
            { id: "c-gnn", name: "Graph Neural Networks (GNNs)", summary: "Message-passing architectures operating on molecular, social, and dependency graphs.", phaseKey: "phase-4" },
          ],
        },
      ],
    },
    {
      id: "generative-ai",
      name: "Generative AI & foundation models",
      icon: "sparkles",
      color: "teal",
      subfields: [
        {
          id: "llm-internals",
          name: "LLM architecture & tokenization",
          concepts: [
            { id: "c-bpe", name: "Byte-Pair Encoding (BPE) & token embeddings", summary: "Subword vocabulary construction and mapping discrete tokens into dense vectors.", phaseKey: "phase-5" },
            { id: "c-causal-gpt", name: "Causal decoder blocks (SwiGLU, GQA)", summary: "Modern GPT/Llama/Gemini block geometry optimizing memory bandwidth and expressivity.", phaseKey: "phase-5" },
            { id: "c-decoding", name: "Decoding strategies (Temperature, Top-p, Speculative)", summary: "Controlling determinism, diversity, and fast draft-verified token generation.", phaseKey: "phase-5" },
          ],
        },
        {
          id: "multimodal-gen",
          name: "Diffusion, VAEs & multimodal models",
          concepts: [
            { id: "c-vae-flow", name: "VAEs & Normalizing Flows", summary: "Latent variable models optimizing variational lower bounds (ELBO).", phaseKey: "phase-4" },
            { id: "c-diffusion", name: "Denoising Diffusion & Flow Matching", summary: "Iterative score-based synthesis powering high-fidelity image, video, and audio generation.", phaseKey: "phase-4" },
            { id: "c-vlm", name: "Vision-Language & Native Multimodal Models", summary: "Cross-modal alignment uniting text, vision, audio, and tool streams.", phaseKey: "phase-5" },
          ],
        },
      ],
    },
    {
      id: "training-alignment",
      name: "Model training, fine-tuning & alignment",
      icon: "layers",
      color: "emerald",
      subfields: [
        {
          id: "pretraining-scaling",
          name: "Pretraining & scaling laws",
          concepts: [
            { id: "c-chinchilla", name: "Chinchilla & inference-aware scaling laws", summary: "Balancing parameter count, token volume, and compute budgets rigorously.", phaseKey: "phase-5" },
            { id: "c-mixed-prec", name: "Mixed precision (BF16/FP8) & distributed training", summary: "FSDP, tensor/pipeline parallelism, and activation checkpointing across GPU clusters.", phaseKey: "phase-5" },
          ],
        },
        {
          id: "post-training",
          name: "Post-training & preference alignment",
          concepts: [
            { id: "c-sft-lora", name: "SFT, LoRA & QLoRA adaptation", summary: "Parameter-efficient fine-tuning with curated instruction datasets.", phaseKey: "phase-5" },
            { id: "c-rlhf-dpo", name: "RLHF, DPO & GRPO reasoning alignment", summary: "Aligning policy outputs to human preferences and verifiable reward signals.", phaseKey: "phase-5" },
          ],
        },
      ],
    },
    {
      id: "inference-infra",
      name: "Inference & AI infrastructure",
      icon: "cpu",
      color: "cobalt",
      subfields: [
        {
          id: "serving-engines",
          name: "Serving & memory optimization",
          concepts: [
            { id: "c-kv-cache", name: "KV caching & PagedAttention (vLLM)", summary: "Eliminating redundant attention compute and memory fragmentation at scale.", phaseKey: "phase-6" },
            { id: "c-quant", name: "Quantization (INT8, INT4, AWQ, GGUF)", summary: "Compressing weights and activations for high-throughput low-cost serving.", phaseKey: "phase-6" },
            { id: "c-latency", name: "TTFT, TPOT & continuous batching", summary: "Instrumenting time-to-first-token, inter-token latency, and semantic caching.", phaseKey: "phase-6" },
          ],
        },
        {
          id: "observability-evals",
          name: "Evaluation harnesses & observability",
          concepts: [
            { id: "c-llm-judge", name: "Golden datasets & LLM-as-a-Judge", summary: "Rubric-grounded automated evals and CI regression gates before every prompt/model change.", phaseKey: "phase-6" },
            { id: "c-tracing", name: "Distributed tracing & cost routing", summary: "Span-level latency/token telemetry and multi-model fallback routing.", phaseKey: "phase-6" },
          ],
        },
      ],
    },
    {
      id: "context-rag",
      name: "Knowledge & context engineering",
      icon: "database",
      color: "teal",
      subfields: [
        {
          id: "retrieval-pipelines",
          name: "Production RAG & hybrid search",
          concepts: [
            { id: "c-chunking", name: "Semantic & layout-aware chunking", summary: "Preserving document structure, tables, and headings during ingestion.", phaseKey: "phase-6" },
            { id: "c-hybrid", name: "Dense vector + BM25 lexical fusion", summary: "Combining semantic recall with exact keyword precision via Reciprocal Rank Fusion.", phaseKey: "phase-6" },
            { id: "c-rerank", name: "Cross-encoder reranking & citation grounding", summary: "Boosting top-k precision and verifying every claim against retrieved spans.", phaseKey: "phase-6" },
          ],
        },
        {
          id: "memory-context",
          name: "Context windows & memory systems",
          concepts: [
            { id: "c-context-comp", name: "Context compaction & prompt caching", summary: "Preventing context rot while cutting repeated prefix costs by up to 90%.", phaseKey: "phase-6" },
            { id: "c-episodic", name: "Episodic, semantic & procedural memory", summary: "Persisting user preferences, facts, and learned workflows cleanly across sessions.", phaseKey: "phase-7" },
          ],
        },
      ],
    },
    {
      id: "agentic-systems",
      name: "Agentic workflows, tools & safety",
      icon: "bot",
      color: "rose",
      subfields: [
        {
          id: "agent-patterns",
          name: "Orchestration patterns & tool calling",
          concepts: [
            { id: "c-workflows", name: "Routing, orchestrator-worker & evaluator loops", summary: "Composable agentic control flows prioritizing reliability over unbounded autonomy.", phaseKey: "phase-7" },
            { id: "c-mcp", name: "Typed tool schemas & Model Context Protocol (MCP)", summary: "Standardizing tool discovery, structured arguments, and deterministic verification hooks.", phaseKey: "phase-7" },
            { id: "c-multi-agent", name: "Multi-agent coordination & state checkpoints", summary: "Isolated subagent contexts, shared task boards, and human-in-the-loop approvals.", phaseKey: "phase-7" },
          ],
        },
        {
          id: "safety-guardrails",
          name: "Guardrails, sandboxing & trajectory evals",
          concepts: [
            { id: "c-injection", name: "Prompt injection defense & PII redaction", summary: "Separating untrusted tool outputs from system instructions and sanitizing data.", phaseKey: "phase-6" },
            { id: "c-traj-eval", name: "Trajectory evaluation & pass@k reliability", summary: "Measuring multi-step tool accuracy, step budgets, and sandboxed permission boundaries.", phaseKey: "phase-7" },
          ],
        },
      ],
    },
  ],
};

/* ============================================================================
   2. UNIVERSAL BUILDERS FOR ANY OTHER SKILL (FLAGSHIP OR CUSTOM AI)
   ============================================================================ */

export function getMasterArchitectureForSkill(
  blueprint: SkillBlueprintDTO
): MasterArchitectureData {
  if (blueprint.slug === "ai-ml-infrastructure") {
    return AI_ML_ARCHITECTURE;
  }

  // Synthesize a clean 5-Tier, 10-to-12-Layer Bottom-Up Engineering Stack directly from the skill's own phases & pillars
  const pillars = blueprint.knowledgeMap.pillars;
  const phases = blueprint.phases;

  const tierMeta: Array<{
    roman: string;
    label: string;
    color: AccentTone;
  }> = [
    { roman: "I", label: "FOUNDATIONAL SYSTEMS", color: "slate" },
    { roman: "II", label: "CORE MECHANICS & MODELS", color: "amber" },
    { roman: "III", label: "APPLIED ENGINEERING & PATTERNS", color: "teal" },
    { roman: "IV", label: "EXECUTION, QUALITY & TOOLING", color: "cobalt" },
    { roman: "V", label: "PRODUCTION MASTERY & SCALE", color: "violet" },
  ];

  // Collect ordered bottom-up layers from phases and their module groups
  const rawLayers: Array<{
    title: string;
    subtopics: string[];
    detail: string;
    phaseKey: string;
  }> = [];

  phases.forEach((phase, idx) => {
    const pillar = pillars[idx];
    const mods = phase.modules;
    if (mods.length >= 4) {
      const mid = Math.ceil(mods.length / 2);
      const firstHalf = mods.slice(0, mid);
      const secondHalf = mods.slice(mid);
      rawLayers.push({
        title: pillar?.name || phase.title,
        subtopics: firstHalf.map((m) => m.title.split("(")[0].trim()).slice(0, 4),
        detail: pillar?.summary || phase.prerequisiteFrom,
        phaseKey: phase.phaseKey,
      });
      rawLayers.push({
        title: `${phase.title} — Applied Depth`,
        subtopics: secondHalf.map((m) => m.title.split("(")[0].trim()).slice(0, 4),
        detail: phase.whyNotSkip,
        phaseKey: phase.phaseKey,
      });
    } else {
      rawLayers.push({
        title: pillar?.name || phase.title,
        subtopics: mods.map((m) => m.title.split("(")[0].trim()).slice(0, 4),
        detail: pillar?.summary || phase.whyNotSkip,
        phaseKey: phase.phaseKey,
      });
    }
  });

  // Number bottom-up: 1 .. N
  const numbered = rawLayers.map((l, idx) => ({
    ...l,
    num: idx + 1,
  }));

  // Distribute into 5 tiers bottom-up, then reverse tiers & layers inside tiers so highest tier sits at top (V -> I)
  const buckets: ArchitectureLayerItem[][] = [[], [], [], [], []];
  numbered.forEach((layer, idx) => {
    const bucketIdx = Math.min(
      4,
      Math.floor((idx / Math.max(1, numbered.length)) * 5)
    );
    buckets[bucketIdx].push(layer);
  });

  const tiers: ArchitectureTier[] = tierMeta
    .map((meta, idx) => ({
      id: `tier-${idx + 1}`,
      roman: meta.roman,
      label: meta.label,
      color: meta.color,
      layers: [...buckets[idx]].reverse(),
    }))
    .filter((t) => t.layers.length > 0)
    .reverse();

  return {
    eyebrow: "MASTER REFERENCE ARCHITECTURE · BOTTOM-UP ENGINEERING",
    title: `${numbered.length}-Layer ${blueprint.title} Stack — Bottom-Up Dependency Map`,
    subtitle:
      "Read bottom-up (Layer 1 upward): every higher capability stands on the fundamentals beneath it. Click any isometric layer to inspect concepts and jump to its phase.",
    tiers,
  };
}

export function getDomainExplorerForSkill(
  blueprint: SkillBlueprintDTO
): DomainExplorerData {
  if (blueprint.slug === "ai-ml-infrastructure") {
    return AI_ML_DOMAIN_EXPLORER;
  }

  const icons: DomainGroup["icon"][] = [
    "sigma",
    "network",
    "chart",
    "brain",
    "cpu",
    "database",
    "bot",
    "shield",
  ];

  const domains: DomainGroup[] = blueprint.knowledgeMap.pillars.map(
    (pillar, pIdx) => {
      const linkedPhase =
        blueprint.phases.find((ph) => ph.phaseKey === pillar.phaseId) ??
        blueprint.phases[pIdx];

      const subfields: DomainSubfield[] = [
        {
          id: `${pillar.id}-core`,
          name: "Core foundational concepts",
          concepts: pillar.topics.map((t, tIdx) => ({
            id: `${pillar.id}-t-${tIdx}`,
            name: t.name,
            summary: t.detail,
            phaseKey: t.phaseId || pillar.phaseId,
          })),
        },
      ];

      if (linkedPhase && linkedPhase.modules.length > 0) {
        subfields.push({
          id: `${pillar.id}-syllabus`,
          name: `${linkedPhase.title} syllabus units`,
          concepts: linkedPhase.modules.map((m) => ({
            id: `mod-ref-${m.id}`,
            name: `${m.code}: ${m.title}`,
            summary: m.concepts,
            phaseKey: linkedPhase.phaseKey,
            defaultChecked: m.completed,
          })),
        });
      }

      return {
        id: pillar.id,
        name: pillar.name,
        icon: icons[pIdx % icons.length],
        color: pillar.color,
        subfields,
      };
    }
  );

  return {
    title: "Domain explorer",
    domains,
  };
}
