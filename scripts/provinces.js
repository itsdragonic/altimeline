var lastOwner = "none";

function updateProvinces(year) {
    let nextYear = year;
    let civ = civs[nextYear];
    c = civ["conditions"];
    p = civ["provinces"];

    // Slovakia
    if (civ["HUN"].strength > 0) {
        p.slovakia = "HUN";
    }
    if (civ["CZE"].strength > 0 && civ["CZE"].state > 2) {
        p.slovakia = "CZE";
    }
    if (civ["CZE"].strength > 0 && civ["CZE"].state >= 5) {
        p.slovakia = "independent";
    }
    if (civ["AUS"].state > 3 && civ["AUS"].state < 11) {
        p.slovakia = "AUS";
    }
    if (civ["HUN"].strength > 0 && civ["HUN"].strong) {
        p.slovakia = "HUN";
    }
    if (civ["GER"].state >= 11 && civ["GER"].state <= 14) {
        p.slovakia = "GER";
    }

    if (civ["CZE"].name == "Czechoslovakia" && p.slovakia == "independent") {
        civ["CZE"].name = "Czechia Slovakia";
    }
    if (civ["CZE"].name == "Czechoslovakia" && p.slovakia == "HUN") {
        civ["CZE"].name = "Czechia";
    }
    if (p.slovakia == "AUS" && !civ["CZE"].strong) {
        civ["CZE"].hideName = true;
    } else {
        civ["CZE"].hideName = false;
    }

    // Hungary
    p.hungary = "HUN";
    if (civ["AUS"].state >= 5 && civ["AUS"].state <= 10) {
        p.hungary = "AUS";
    }
    if (civ["HUN"].strength > 0 && civ["HUN"].strong) {
        p.hungary = "HUN";
    }
    if (civ["HUN"].strength > 0 && civ["AUS"].state == 11) {
        p.hungary = "HUN";
    }

    if (p.hungary != "HUN") {
        civ["HUN"].hideName = true;
    } else {
        civ["HUN"].hideName = false;
    }

    if (civ["AUS"].name == "Austria-Hungary" && civ["HUN"].strong && civ["HUN"].strength > 0) {
        civ["AUS"].name = "Austria";
        civ["AUS"].size -= 2;
    }

    // Moldova
    // TODO: prevent moldova being empty like in 8Ht16J7J, G76975N7
    if (civ["UKR"].strength > 0 && civ["UKR"].state == "a" &&
        civ["ROA"].state == 2
    ) {
        civ["ROA"].state = 6;
    }

    // African Colonization
    if (civ["ENGx"].owner == civ["PORa"].owner && civ["ENGx"].owner != "none") {
        civ["PORa"].hideName = true;
    } else {
        civ["PORa"].hideName = false;
    }
    if (civ["ENGx"].owner == civ["ITAx"].owner && civ["ENGx"].owner != "none"
    ) {
        civ["ITAx"].hideName = true;
    } else {
        civ["ITAx"].hideName = false;
    }

    if (civ["EGY"].owner == civ["LIB"].owner && civ["EGY"].owner != "none"
    ) {
        civ["LIB"].hideName = true;
    } else {
        civ["LIB"].hideName = false;
    }
    if (civ["FRAx"].owner == civ["LIB"].owner && civ["FRAx"].owner != "none"
    ) {
        civ["LIB"].hideName = true;
    } else {
        civ["LIB"].hideName = false;
    }

    if (civ["FRAx"].owner == civ["SPAx"].owner && civ["FRAx"].owner != "none") {
        civ["SPAx"].hideName = true;
    } else {
        civ["SPAx"].hideName = false;
    }
    if (civ["FRAx"].owner == civ["ENGn"].owner && civ["FRAx"].owner != "none") {
        civ["ENGn"].hideName = true;
    } else {
        civ["ENGn"].hideName = false;
    }
    if (civ["FRAx"].owner == civ["ENGx"].owner && civ["FRAx"].owner != "none") {
        civ["ENGx"].hideName = true;
    } else {
        civ["ENGx"].hideName = false;
    }

    if (civ["LIB"].state == 2 &&
        civ["FRAx"].owner != civ["ENGx"].owner && civ["FRAx"].owner != civ["EGY"].owner && civ["FRAx"].owner != "none" && civ["EGY"].strength > 0
    ) {
        civ["LIB"].state = 3;
    }

    // American Colonization
    if (civ["GUY"].owner == civ["SUR"].owner && civ["GUY"].owner != "none") {
        civ["SUR"].hideName = true;
        civ["GUY"].y = 595;
    } else {
        civ["SUR"].hideName = false;
        civ["GUY"].y = 585;
    }

    if (civ["SUR"].owner == civ["FGU"].owner && civ["SUR"].owner != "none") {
        civ["FGU"].hideName = true;
        civ["SUR"].y = 615;
    } else {
        civ["FGU"].hideName = false;
        civ["SUR"].y = 595;
    }

    if (civ["CAN"].owner == civ["QUE"].owner && civ["CAN"].owner != "none") {
        civ["QUE"].hideName = true;
    } else {
        civ["QUE"].hideName = false;
    }

    civ["ALA"].hideName = false;
    if (civ["ALA"].owner == "RUS" ||
        (civ["ALA"].owner == "CHI" && !Number.isInteger(civ["CHI"].state)) ||
        civ["ALA"].owner == "USA"
    ) {
        if (isGlobe) civ["ALA"].hideName = true;
    }

    // Asian Logic
    if (civ["DUTi"].owner == civ["MLY"].owner && civ["DUTi"].owner != "none") {
        civ["MLY"].hideName = true;
    } else {
        civ["MLY"].hideName = false;
    }
    if (civ["DUTi"].owner == civ["PORi"].owner && civ["DUTi"].owner != "none") {
        civ["PORi"].hideName = true;
    } else {
        civ["PORi"].hideName = false;
    }
    if (civ["VIE"].owner == civ["THA"].owner && civ["VIE"].owner != "none") {
        civ["THA"].hideName = true;
    } else {
        civ["THA"].hideName = false;
    }

    if (civ["VIE"].state == 5 && civ["THA"].strength > 0) {
        civ["CAM"].hideName = true;
    } else {
        civ["CAM"].hideName = false;
    }

    // Australia Logic
    if (civ["AUZ"].state == 2 && civ["AUZ"].owner == civ["FRAz"].owner && civ["AUZ"].owner != "none") {
        civ["FRAz"].hideName = true;
    } else {
        civ["FRAz"].hideName = false;
    }
    if (civ["AUZ"].state == 2 && civ["AUZ"].owner == civ["DUTz"].owner && civ["AUZ"].owner != "none") {
        civ["DUTz"].hideName = true;
    } else {
        civ["DUTz"].hideName = false;
    }
    if (civ["AUZ"].state == 2 && civ["AUZ"].owner == civ["PORz"].owner && civ["AUZ"].owner != "none") {
        civ["PORz"].hideName = true;
    } else {
        civ["PORz"].hideName = false;
    }

    if (civ["FRAz"].owner == civ["DUTz"].owner && civ["FRAz"].owner != "none") {
        civ["DUTz"].hideName = true;
    }

    // Global Rules
    if (civ["POL"].weak) {
        civ["POL"].merge = [];
    }

    // Debugging
    if (p.slovakia != lastOwner) {
        lastOwner = p.slovakia;
        console.log("Current year:", year, " | slovakia data:", p.slovakia, " | lastOwner is:", lastOwner);
    }
}