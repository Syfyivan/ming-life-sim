const ROUTE_TARGETS = [
  '路径一 · 留乡佃田',
  '路径二 · 受雇长工 / 短工',
  '路径三 · 入城学徒',
  '路径四 · 徽商式亦贾亦儒',
  '路径五 · 读书应举'
];

const ROUTE_AWARE_HEIR_ROUTES = [
  {
    routeName: '路径一 · 留乡佃田',
    routeState: {
      路线: '留乡佃田',
      识字: true,
      农事历练: 4,
      最近农闲营生层级: '家传农事底子',
      最近农闲营生收益: 140
    }
  },
  {
    routeName: '路径二 · 受雇长工 / 短工',
    routeState: {
      路线: '受雇长工/短工',
      识字: true,
      农事历练: 1,
      雇工历练: 3,
      雇技进度: 2,
      雇身份: '外出佣工'
    }
  },
  {
    routeName: '路径三 · 入城学徒',
    routeState: {
      路线: '入城学徒',
      识字: true,
      学徒合同: '说合中',
      学徒授艺度: 2,
      学徒去向: '留店伙计'
    }
  },
  {
    routeName: '路径四 · 徽商式亦贾亦儒',
    routeState: {
      路线: '徽商式亦贾亦儒',
      识字: true,
      商历练: 3,
      商信誉: 2,
      账房进度: 2,
      识货进度: 1,
      累计反哺银: 2,
      商路供读银: 1,
      未回款银: 1
    }
  },
  {
    routeName: '路径五 · 读书应举',
    routeState: {
      路线: '读书应举',
      识字: true,
      保结进度: 1,
      童试层级: 1,
      举业结局: '县试未冠'
    }
  }
];

const ROUTE_AWARE_HEIR_SCENARIOS = [
  {
    name: '独子承家',
    patch: {
      子数: 1,
      女数: 1,
      白银: 3,
      铜钱: 180,
      存米: 5,
      田亩: 3,
      负债银: 2,
      委托营生: '兄代管薄田',
      委托租谷: 2,
      委托待收租谷: 1
    },
    expectedIdentity: {
      承继身份: '独子',
      承嗣来路: '本支独子承继',
      承继定位: '独子承家'
    },
    stageTokens: ['待收委托田租1石']
  },
  {
    name: '次子承余数',
    patch: {
      子数: 3,
      女数: 1,
      白银: 6,
      铜钱: 5,
      存米: 6,
      田亩: 5,
      负债银: 10,
      委托营生: '兄代管薄田',
      委托租谷: 5,
      委托待收租谷: 2
    },
    expectedIdentity: {
      承继身份: '次子'
    },
    stageTokens: ['余数落房：按第2子落份', '待收委托田租1石']
  },
  {
    name: '绝嗣旁支承继',
    patch: {
      子数: 0,
      女数: 1,
      白银: 3,
      铜钱: 180,
      存米: 5,
      田亩: 3,
      负债银: 1,
      承继身份: '旁支继子',
      承嗣来路: '旁支过继',
      承继定位: '旁支接祧续户',
      委托营生: '兄代管薄田',
      委托租谷: 2,
      委托待收租谷: 1
    },
    expectedIdentity: {
      承继身份: '旁支继子',
      承嗣来路: '旁支过继',
      承继定位: '旁支接祧续户'
    },
    stageTokens: ['待收委托田租1石']
  }
];

const ROUTE_AWARE_RESTART_SCENARIOS = [
  {
    name: '独子守成重选',
    expectedIdentity: '独子',
    routeState: {
      路线: '留乡佃田',
      识字: true,
      农事历练: 4
    },
    patch: {
      年龄: 63,
      妻室: true,
      子数: 1,
      女数: 1,
      白银: 3,
      铜钱: 210,
      存米: 5,
      田亩: 3,
      负债银: 1,
      家族: 65,
      承嗣来路: '本支独子承继',
      承继定位: '独子守成续户',
      家传农事: 2,
      家传书香: 1,
      委托营生: '出佃收租',
      委托租谷: 1,
      委托待收租谷: 1
    }
  },
  {
    name: '旁支续脉独子重开',
    expectedIdentity: '独子',
    routeState: {
      路线: '留乡佃田',
      识字: true,
      农事历练: 3
    },
    patch: {
      年龄: 61,
      妻室: true,
      子数: 1,
      女数: 1,
      白银: 4,
      铜钱: 230,
      存米: 5,
      田亩: 2,
      负债银: 1,
      家族: 63,
      承嗣来路: '旁支过继·旁支续承·本支独子承继',
      承继定位: '旁支接祧续户',
      家传农事: 2,
      家传书香: 1,
      供读底子: 1,
      旧门路衰减: 2,
      委托营生: '出佃收租',
      委托租谷: 1,
      委托待收租谷: 1
    }
  },
  {
    name: '旁支续脉次子重开',
    expectedIdentity: '次子',
    routeState: {
      路线: '读书应举',
      识字: true,
      保结进度: 1,
      童试层级: 1
    },
    patch: {
      年龄: 62,
      妻室: true,
      子数: 3,
      女数: 1,
      白银: 3,
      铜钱: 260,
      存米: 4,
      田亩: 2,
      负债银: 1,
      家族: 64,
      承嗣来路: '旁支过继·旁支续承·本支次子承继',
      承继定位: '旁支接祧续户',
      家传书香: 2,
      供读底子: 1,
      旧门路衰减: 2,
      委托营生: '兄代管薄田',
      委托租谷: 1,
      委托待收租谷: 2
    }
  },
  {
    name: '次子候读重选',
    expectedIdentity: '次子',
    routeState: {
      路线: '徽商式亦贾亦儒',
      识字: true,
      商历练: 4,
      商信誉: 2,
      账房进度: 2,
      识货进度: 1
    },
    patch: {
      年龄: 64,
      妻室: true,
      子数: 3,
      女数: 1,
      白银: 6,
      铜钱: 260,
      存米: 6,
      田亩: 2,
      负债银: 3,
      家族: 66,
      承继身份: '次子',
      承嗣来路: '本支次子承继',
      承继定位: '长兄续商·次子候读',
      家传书香: 1,
      城里门路: 1,
      商路门路: 2,
      供读底子: 1,
      旧门路衰减: 1,
      委托营生: '兄代管薄田',
      委托租谷: 1,
      委托待收租谷: 2
    }
  },
  {
    name: '旁支续承重选',
    expectedIdentity: '旁支继子',
    routeState: {
      路线: '读书应举',
      识字: true,
      保结进度: 1,
      童试层级: 1
    },
    patch: {
      年龄: 62,
      妻室: true,
      子数: 0,
      女数: 1,
      白银: 2,
      铜钱: 240,
      存米: 4,
      田亩: 1,
      负债银: 2,
      家族: 61,
      承嗣来路: '旁支过继·旁支续承',
      承继定位: '旁支接祧续户',
      家传书香: 2,
      商路门路: 1,
      供读底子: 2,
      旧门路衰减: 2,
      委托营生: '出佃收租',
      委托租谷: 0,
      委托待收租谷: 2
    }
  }
];

const CARRY_IDENTITY_KEYS = ['父辈路线', '承继身份', '承嗣来路', '承继定位'];
const CARRY_NUMERIC_KEYS = [
  '家传书香',
  '城里门路',
  '商路门路',
  '家传手艺',
  '家传农事',
  '亦贾亦儒底子',
  '供读底子',
  '旧门路衰减'
];
const DELEGATED_ESTATE_KEYS = ['委托营生', '委托租谷', '委托待收租谷'];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function buildRouteAwareHeirMatrixFixtures(basePatch) {
  return ROUTE_AWARE_HEIR_ROUTES.flatMap((route, routeIndex) => {
    return ROUTE_AWARE_HEIR_SCENARIOS.map((scenario, scenarioIndex) => ({
      route,
      scenario: clone(scenario),
      patch: Object.assign({}, basePatch || {}, route.routeState, scenario.patch),
      seed: 9800 + routeIndex * 10 + scenarioIndex
    }));
  });
}

function buildRouteAwareRestartMatrixFixtures() {
  return ROUTE_AWARE_RESTART_SCENARIOS.flatMap((scenario, scenarioIndex) => {
    return ROUTE_TARGETS.map((targetRoute, routeIndex) => ({
      targetRoute,
      scenario: clone(scenario),
      patch: Object.assign({}, scenario.routeState, scenario.patch),
      seed: 9950 + scenarioIndex * 10 + routeIndex
    }));
  });
}

module.exports = {
  ROUTE_TARGETS,
  ROUTE_AWARE_HEIR_ROUTES,
  ROUTE_AWARE_HEIR_SCENARIOS,
  ROUTE_AWARE_RESTART_SCENARIOS,
  CARRY_IDENTITY_KEYS,
  CARRY_NUMERIC_KEYS,
  DELEGATED_ESTATE_KEYS,
  buildRouteAwareHeirMatrixFixtures,
  buildRouteAwareRestartMatrixFixtures
};
