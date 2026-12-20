<?php
const GOALS = ["Maintenance", "Muscle gain", "Fat loss"];

function validProfile(array $data): bool
{
    $height = $data["height"] ?? "";
    $weight = $data["weight"] ?? "";
    return is_numeric($height) &&
        $height >= 1 &&
        $height <= 300 &&
        is_numeric($weight) &&
        $weight >= 0.1 &&
        $weight <= 1000 &&
        in_array($data["goal"] ?? "", GOALS, true);
}

function saveProfile(PDO $db, string $id, array $data): void
{
    $sql = 'INSERT INTO nutrition_profiles(user_id,height,weight,goal) VALUES(?,?,?,?)
            ON DUPLICATE KEY UPDATE height=?, weight=?, goal=?';
    $values = [$data["height"], $data["weight"], $data["goal"]];
    $db->prepare($sql)->execute([$id, ...$values, ...$values]);
}

function nutritionData(string $id): array
{
    try {
        $db = db();
        $profile = $db->prepare(
            "SELECT height,weight,goal FROM nutrition_profiles WHERE user_id=?",
        );
        $profile->execute([$id]);
        $foods = $db->prepare("SELECT category AS `group`,diet,name,portion,cost,kcal,protein,carbs,fat
            FROM foods WHERE owner_id='shared' OR owner_id=? ORDER BY id");
        $foods->execute([$id]);
        return [
            "profile" => $profile->fetch(PDO::FETCH_ASSOC),
            "foods" => $foods->fetchAll(PDO::FETCH_ASSOC),
        ];
    } catch (PDOException $e) {
        return ["error" => "Food database unavailable. Run nutrition.sql and reload."];
    }
}

function nutritionRequest(): never
{
    header("Content-Type: application/json");
    if (
        !isset($_SESSION["id"]) ||
        !hash_equals($_SESSION["csrf"], (string) ($_POST["csrf"] ?? ""))
    ) {
        http_response_code(403);
        exit(json_encode(["error" => "Session expired. Reload and sign in again."]));
    }
    $id = $_SESSION["id"];
    try {
        if ($_GET["nutrition"] === "profile") {
            if (!validProfile($_POST)) {
                throw new InvalidArgumentException();
            }
            saveProfile(db(), $id, $_POST);
        } else {
            $name = trim($_POST["name"] ?? "");
            $portion = trim($_POST["portion"] ?? "");
            $group = $_POST["group"] ?? "";
            $diet = $_POST["diet"] ?? "";
            if (
                !$name ||
                !$portion ||
                strlen($name) > 100 ||
                strlen($portion) > 100 ||
                !in_array($group, ["single", "breakfast", "main", "snack"], true) ||
                !in_array($diet, ["plant", "veg", "mixed"], true)
            ) {
                throw new InvalidArgumentException();
            }
            $values = [$id, $group, $diet, $name, $portion];
            foreach (["cost", "kcal", "protein", "carbs", "fat"] as $field) {
                $n = $_POST[$field] ?? "";
                if (!is_numeric($n) || $n < 0 || $n > 9999) {
                    throw new InvalidArgumentException();
                }
                $values[] = $n;
            }
            db()
                ->prepare(
                    'INSERT INTO foods(owner_id,category,diet,name,portion,cost,kcal,protein,carbs,fat)
                VALUES(?,?,?,?,?,?,?,?,?,?)',
                )
                ->execute($values);
        }
        echo json_encode(nutritionData($id));
    } catch (InvalidArgumentException $e) {
        echo json_encode(["error" => "Check the name, serving and numeric values."]);
    } catch (PDOException $e) {
        echo json_encode([
            "error" =>
                ($e->errorInfo[1] ?? 0) === 1062
                    ? "This food and unit already exist."
                    : "Could not save. Check the nutrition database.",
        ]);
    }
    exit();
}
