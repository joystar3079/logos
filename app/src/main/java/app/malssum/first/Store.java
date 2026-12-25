package app.malssum.first;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONException;
import org.json.JSONObject;

/** 설정과 읽은 자리를 휴대폰 안에만 저장한다. 내용은 화면(app.js)이 쓰는 JSON 그대로다. */
final class Store {
    private Store() { }

    private static SharedPreferences box(Context c) {
        return c.getSharedPreferences("malssum", Context.MODE_PRIVATE);
    }

    static String load(Context c) {
        return box(c).getString("state", "");
    }

    static void save(Context c, String json) {
        box(c).edit().putString("state", json).commit();
    }

    private static JSONObject state(Context c) {
        try {
            return new JSONObject(load(c));
        } catch (JSONException e) {
            return new JSONObject();          // 아직 저장한 것이 없으면 처음 값을 쓴다
        }
    }

    /** 말씀 화면을 켜 두었는지 */
    static boolean on(Context c) {
        return state(c).optBoolean("on", true);
    }

    /** 말씀 보는 시간(초) */
    static int seconds(Context c) {
        return Math.max(1, Math.min(300, state(c).optInt("secs", 10)));
    }
}
