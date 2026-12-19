/** Which of the Voidwraith's numbered bones is which, read off its rest pose (the figure faces +z, its right on +x). */
export const WRAITH_BONES = {
  spine: ["Bone_003", "Bone_002", "Bone_001"],
  head: "Bone_008",
  neck: "Bone_009",
  upperArms: { right: "Bone_013", left: "Bone_016" },
  forearms: { right: "Bone_012", left: "Bone_015" },
  claws: {
    right: [
      ["Bone_022", "Bone_021", "Bone_020"],
      ["Bone_025", "Bone_024", "Bone_023"],
      ["Bone_028", "Bone_027", "Bone_026"],
      ["Bone_031", "Bone_030", "Bone_029"],
      ["Bone_033", "Bone_032"],
    ],
    left: [
      ["Bone_036", "Bone_035", "Bone_034"],
      ["Bone_039", "Bone_038", "Bone_037"],
      ["Bone_042", "Bone_041", "Bone_040"],
      ["Bone_045", "Bone_044", "Bone_043"],
      ["Bone_047", "Bone_046"],
    ],
  },
  /** The spikes off its shoulders. */
  spikes: ["Bone_014", "Bone_017", "Bone_011"],
  /** Its trailing tail of smoke, root first. */
  tail: ["Bone_005", "Bone_004", "Bone_010", "Bone_019", "Bone_018"],
} as const;
