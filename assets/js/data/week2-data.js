/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 */

// Week2 static Primer-BLAST teaching dataset.
export const WEEK2_DATA = {
  meta: {
    project: "《ET创新实验》课内练习：NCBI Primer-BLAST 引物验证",
    database: "RefSeq representative genomes",
    storageKey: "et_week2_primer_blast_workspace"
  },
  thresholds: {
    productLengthToleranceRatio: 0.1,
    maxProductLengthWithoutExpected: 1500,
    primerLengthMin: 18,
    primerLengthMax: 25,
    gcMin: 40,
    gcMax: 60,
    tmDeltaMax: 5,
    selfComplementarityMax: 8,
    self3ComplementarityMaxExclusive: 4
  },
  locationOptions: [
    { value: "inTarget", label: "在目标区域", pass: true },
    { value: "offTarget", label: "不在目标区域", pass: false }
  ],
  iupacCodes: [
    { code: "W", bases: "A/T" },
    { code: "S", bases: "G/C" },
    { code: "M", bases: "A/C" },
    { code: "K", bases: "G/T" },
    { code: "R", bases: "A/G" },
    { code: "Y", bases: "C/T" },
    { code: "H", bases: "A/C/T" },
    { code: "B", bases: "C/G/T" },
    { code: "V", bases: "A/C/G" },
    { code: "D", bases: "A/G/T" },
    { code: "N", bases: "任意碱基" }
  ],
  pairs: [
    {
      id: "Pair A",
      title: "奈瑟菌属引物",
      target: "Neisseria",
      template: "",
      forward: "CTGGCGCGGTATGGTCGGTT",
      reverse: "GCCGACGTTGGAAGTGGTAAAG",
      organism: "Neisseria",
      database: "RefSeq representative genomes",
      expectedProductLength: 103,
      expectedProductText: "103 bp",
      category: "属水平引物",
      focus: ""
    },
    {
      id: "Pair B",
      title: "罗氏菌属引物",
      target: "Rothia",
      template: "",
      forward: "CAATCTCYGCATGGGGTGTT",
      reverse: "AGCCCCGAAGGRAAACRCCATC",
      organism: "Rothia",
      database: "RefSeq representative genomes",
      expectedProductLength: 842,
      expectedProductText: "842 bp",
      category: "属水平引物",
      focus: ""
    },
    {
      id: "Pair C",
      title: "Streptococcus mutans 引物",
      target: "Streptococcus mutans",
      template: "M17361",
      forward: "ACTACACTTTCGGGTGGCTTGG",
      reverse: "CAGTATAAGCGCCAGTTTCATC",
      organism: "Streptococcus mutans",
      database: "RefSeq representative genomes",
      expectedProductLength: 517,
      expectedProductText: "517 bp",
      category: "种水平引物",
      focus: "目标基因为 gtfB 区域；注意观察是否匹配到目标区域。"
    },
    {
      id: "Pair D",
      title: "Porphyromonas gingivalis 引物",
      target: "Porphyromonas gingivalis",
      template: "",
      forward: "AGGCAGCTTGCCATACTGCG",
      reverse: "ACTGTTAGCAACTACCGATGT",
      organism: "Porphyromonas gingivalis",
      database: "RefSeq representative genomes",
      expectedProductLength: 404,
      expectedProductText: "404 bp",
      category: "种水平引物",
      focus: ""
    },
    {
      id: "Pair E",
      title: "16S rRNA 通用引物",
      target: "16S rRNA",
      template: "",
      forward: "CCTACGGGNGGCWGCAG",
      reverse: "GACTACHVGGGTATCTAATCC",
      organism: "Escherichia coli",
      database: "RefSeq representative genomes",
      expectedProductLength: 460,
      expectedProductText: "460 bp",
      category: "通用基因引物",
      focus: ""
    },
    {
      id: "Pair F",
      title: "Streptococcus sanguinis 引物",
      target: "Streptococcus sanguinis",
      template: "",
      forward: "GAAGCCATTTTGCCTAGATTGATGG",
      reverse: "CCATACCGATTCCTTACTCTAAATTT",
      organism: "Streptococcus sanguinis",
      database: "RefSeq representative genomes",
      expectedProductLength: 475,
      expectedProductText: "475 bp",
      category: "种水平引物",
      focus: ""
    },
    {
      id: "Pair G",
      title: "长片段产物示例",
      target: "Streptococcus mutans",
      template: "",
      forward: "AGAGTTTGATCCTGGCTCAG",
      reverse: "TACGGGTACCTTGTTACGACTT",
      organism: "Streptococcus mutans",
      database: "RefSeq representative genomes",
      expectedProductLength: null,
      expectedProductText: "不预设",
      category: "问题示例",
      focus: "重点观察匹配到的产物长度，判断是否超过 1500 bp。"
    },
    {
      id: "Pair H",
      title: "理化参数缺陷示例",
      target: "Streptococcus sobrinus",
      template: "",
      forward: "GATAACTACCTGACAGCTGACT",
      reverse: "AAGCTGCCTTAAGG",
      organism: "Streptococcus sobrinus",
      database: "RefSeq representative genomes",
      expectedProductLength: null,
      expectedProductText: "不预设",
      category: "问题示例",
      focus: "重点查看 Detailed primer reports 中长度、Tm、GC% 和互补性。"
    },
    {
      id: "Pair I",
      title: "靶点逻辑缺陷示例",
      target: "Streptococcus mutans",
      template: "M17361",
      forward: "CAAAGATGAAGAAGCAGTAAT",
      reverse: "GTCTAAAACGAACAGCACT",
      organism: "Streptococcus mutans",
      database: "RefSeq representative genomes",
      expectedProductLength: null,
      expectedProductText: "不预设",
      category: "问题示例",
      focus: "目标基因为 gtfB 区域；重点查看 Graphic view，判断扩增片段是否匹配到目标区域，是否跨越不同基因区域。"
    }
  ]
};

if (typeof window !== "undefined") {
  window.ET_WEEK2_DATA = WEEK2_DATA;
}
