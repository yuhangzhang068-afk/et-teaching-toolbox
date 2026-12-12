/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 */

import { WEEK4_DATA } from "./data/week4-data.js";
import { WEEK2_DATA } from "./data/week2-data.js";
import { bootstrapApp } from "./modules/app-controller.js";

window.ET_WEEK4_DATA = WEEK4_DATA;
window.ET_WEEK2_DATA = WEEK2_DATA;

bootstrapApp();
