const MAX_TRIES = 1000000000;

function formatNumber(value) {
    return Number(value).toLocaleString();
}

function statCard(label, value) {
    return `
        <div class="stat-card">
            <span class="stat-label">${label}</span>
            <span class="stat-value">${value}</span>
        </div>
    `;
}

function setupSimulatorLayout() {
    const triesInput = document.getElementById("tries");
    if (triesInput) {
        triesInput.max = String(MAX_TRIES);
        if (!triesInput.placeholder) {
            triesInput.placeholder = `1 ~ ${formatNumber(MAX_TRIES)}`;
        }
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupSimulatorLayout);
} else {
    setupSimulatorLayout();
}

function runSim() {
    setupSimulatorLayout();

    const tries = parseInt(document.getElementById("tries").value, 10);
    const targetLevel = parseInt(document.getElementById("targetLevel").value, 10);
    const targetModeEnabled = document.getElementById("targetMode").checked;
    const sellModeEnabled = document.getElementById("sellMode").checked;
    const targetFractionRaw = document.getElementById("targetFraction").value.trim();

    if (!Number.isInteger(tries) || tries <= 0 || tries > MAX_TRIES) {
        alert(`총 시도 횟수는 1 이상 ${formatNumber(MAX_TRIES)} 이하의 정수여야 합니다.`);
        return;
    }

    if (!Number.isInteger(targetLevel) || targetLevel < 1 || targetLevel > 20) {
        alert("목표 강화수는 1 ~ 20 사이의 정수여야 합니다.");
        return;
    }

    let targetModeNumerator = null;
    let targetModeDenominator = null;

    if (targetModeEnabled) {
        const cleaned = targetFractionRaw.replace(/\s+/g, "");
        const parts = cleaned.split("/");

        if (parts.length !== 2) {
            alert("타겟 모드 값은 예: 12/115 형식으로 입력해야 합니다.");
            return;
        }

        targetModeNumerator = parseInt(parts[0], 10);
        targetModeDenominator = parseInt(parts[1], 10);

        if (
            !Number.isInteger(targetModeNumerator) ||
            !Number.isInteger(targetModeDenominator) ||
            targetModeNumerator < 0 ||
            targetModeDenominator <= 0 ||
            targetModeNumerator > targetModeDenominator
        ) {
            alert("타겟 모드 분자/분모 값이 올바르지 않습니다.");
            return;
        }
    }

    const probTable = {
        0: [100, 0, 0],
        1: [90, 10, 0],
        2: [80, 20, 0],
        3: [70, 28, 2],
        4: [60, 35, 5],
        5: [50, 40, 10],
        6: [45, 45, 10],
        7: [40, 50, 10],
        8: [35, 55, 10],
        9: [30, 60, 10],
        10: [25, 65, 10],
        11: [22, 68, 10],
        12: [20, 70, 10],
        13: [18, 72, 10],
        14: [15, 75, 10],
        15: [12, 78, 10],
        16: [10, 80, 10],
        17: [8, 82, 10],
        18: [6, 84, 10],
        19: [4, 85, 11]
    };

    const costTable = {
        0: 10,
        1: 20,
        2: 50,
        3: 100,
        4: 200,
        5: 500,
        6: 1000,
        7: 2000,
        8: 5000,
        9: 10000,
        10: 20000,
        11: 30000,
        12: 40000,
        13: 50000,
        14: 70000,
        15: 100000,
        16: 150000,
        17: 200000,
        18: 300000,
        19: 500000
    };

    const sellTableTarget = {
        1: 91,
        2: 241,
        3: 533,
        4: 1120,
        5: 3182,
        6: 8322,
        7: 20096,
        8: 44872,
        9: 107794,
        10: 256300,
        11: 588613,
        12: 1160492,
        13: 2077134,
        14: 3449864,
        15: 6324936,
        16: 11900935,
        17: 23068580,
        18: 50793295,
        19: 134408357,
        20: 443007235
    };

    const sellTableNormal = {
        1: 10,
        2: 41,
        3: 133,
        4: 414,
        5: 1553,
        6: 4498,
        7: 8085,
        8: 17822,
        9: 45918,
        10: 108967,
        11: 256957,
        12: 536765,
        13: 1065781,
        14: 2085378,
        15: 3674371,
        16: 7270948,
        17: 15937542,
        18: 36815046,
        19: 103884723,
        20: 382375484
    };

    let currentLevel = 0;
    let totalAttemptsDone = 0;
    let totalSwordsDone = 0;
    let successCount = 0;
    let keepCount = 0;
    let destroyCount = 0;
    let levelOneSellCount = 0;
    let targetAchieveCount = 0;
    let totalCost = 0;
    let totalEarned = 0;

    const destroyByLevel = {};
    for (let i = 0; i < 20; i++) {
        destroyByLevel[i] = 0;
    }

    function getSellPrice(level) {
        if (targetModeEnabled) {
            return sellTableTarget[level] || 0;
        }
        return sellTableNormal[level] || 0;
    }

    function resetCurrentSword(countSword = true) {
        if (countSword) {
            totalSwordsDone += 1;
        }
        currentLevel = 0;
    }

    function handleSell(price, countAsTarget, countAsLevelOneSell, countSword = true) {
        totalEarned += price;

        if (countAsTarget) {
            targetAchieveCount += 1;
        }

        if (countAsLevelOneSell) {
            levelOneSellCount += 1;
        }

        resetCurrentSword(countSword);
    }


    for (let i = 0; i < tries; i++) {
        totalAttemptsDone += 1;

        if (sellModeEnabled && currentLevel === targetLevel) {
            let sellPrice;

            if (targetLevel === 1 && targetModeEnabled) {
                const rollTarget = Math.floor(Math.random() * targetModeDenominator);

                if (rollTarget < targetModeNumerator) {
                    sellPrice = sellTableTarget[1];
                } else {
                    sellPrice = sellTableNormal[1];
                }
            } else {
                sellPrice = getSellPrice(currentLevel);
            }

            handleSell(sellPrice, true, false);
            continue;
        }

        if (targetModeEnabled && currentLevel === 1) {
            const rollTarget = Math.floor(Math.random() * targetModeDenominator);

            if (rollTarget >= targetModeNumerator) {
                const sellPrice = sellTableNormal[1] || 0;
                handleSell(sellPrice, false, true, false);
                continue;
            }
        }

        totalCost += costTable[currentLevel] || 0;

        const probs = probTable[currentLevel];
        if (!probs) {
            alert(`확률표에 ${currentLevel}강 데이터가 없습니다.`);
            return;
        }

        const successP = probs[0];
        const keepP = probs[1];
        const destroyP = probs[2];
        const roll = Math.random() * 100;

        if (roll < successP) {
            successCount += 1;
            currentLevel += 1;

            if (currentLevel === targetLevel) {
                if (sellModeEnabled) {
                    // 다음 루프에서 판매
                } else {
                    targetAchieveCount += 1;
                    resetCurrentSword();
                }
            }
        } else if (roll < successP + keepP) {
            keepCount += 1;
        } else if (roll < successP + keepP + destroyP) {
            destroyCount += 1;
            destroyByLevel[currentLevel] += 1;
            resetCurrentSword();
        } else {
            keepCount += 1;
        }
    }

    const targetRate = totalSwordsDone > 0 ? (targetAchieveCount / totalSwordsDone) * 100 : 0;
    const expectedGold = targetAchieveCount > 0 ? totalCost / targetAchieveCount : 0;

    const result = document.getElementById("result");
    const destroyTable = document.getElementById("destroyTable");

    result.innerHTML = `
        <div class="result-grid">
            ${statCard("현재 검 강화 수치", `${currentLevel}강`)}
            ${statCard("총 시도 횟수", formatNumber(totalAttemptsDone))}
            ${statCard("총 강화한 검 개수", formatNumber(totalSwordsDone))}
            ${statCard("총 성공 횟수", formatNumber(successCount))}
            ${statCard("총 유지 횟수", formatNumber(keepCount))}
            ${statCard("총 파괴 횟수", formatNumber(destroyCount))}
            ${statCard("1강 판매 횟수", formatNumber(levelOneSellCount))}
            ${statCard(`총 ${targetLevel}강 ${sellModeEnabled ? "판매" : "도달"} 횟수`, formatNumber(targetAchieveCount))}
            ${statCard(`${targetLevel}강 확률`, `${targetRate.toFixed(6)}%`)}
            ${statCard("총 소모 비용", formatNumber(totalCost))}
            ${statCard("총 획득 비용", formatNumber(totalEarned))}
            ${statCard("총 수익", formatNumber(totalEarned - totalCost))}
            ${statCard(`${targetLevel}강 기대 골드`, sellModeEnabled ? "판매 모드에서는 별도 의미 없음" : formatNumber(Math.round(expectedGold)))}
        </div>
    `;

    let destroyRows = "";
    for (let level = 0; level < 20; level++) {
        destroyRows += `
            <tr>
                <td>${level}강</td>
                <td>${formatNumber(destroyByLevel[level])}</td>
            </tr>
        `;
    }

    destroyTable.innerHTML = `
        <table class="destroy-table">
            <thead>
                <tr>
                    <th>파괴된 강화 수</th>
                    <th>횟수</th>
                </tr>
            </thead>
            <tbody>
                ${destroyRows}
            </tbody>
        </table>
    `;
}
