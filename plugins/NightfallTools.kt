package com.nightfall.tools

import android.app.Activity
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import org.json.JSONObject

class NightfallPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(NightfallTools(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

class NightfallTools(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context), LifecycleEventListener {
    override fun getName() = "NightfallTools"
    private val main = Handler(Looper.getMainLooper())
    private var engine: TextToSpeech? = null
    private var reading: Promise? = null
    private var generation = 0
    private val saveRequest = 42813
    private var export: Pair<String, Promise>? = null

    private val results = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
            if (requestCode != saveRequest) return
            val (json, promise) = export ?: return
            export = null
            val uri = data?.data
            if (resultCode != Activity.RESULT_OK || uri == null) {
                promise.resolve(false)
                return
            }
            Thread {
                try {
                    val report = JSONObject(json)
                    val bitmap = Bitmap.createBitmap(1080, report.getInt("height").coerceIn(540, 2200), Bitmap.Config.ARGB_8888)
                    try {
                        val canvas = Canvas(bitmap)
                        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
                        val items = report.getJSONArray("items")
                        for (i in 0 until items.length()) {
                            val item = items.getJSONObject(i)
                            val x = item.getInt("x").toFloat()
                            val y = item.getInt("y").toFloat()
                            val width = item.getInt("width").toFloat()
                            paint.color = Color.parseColor(item.getString("ink"))
                            if (item.has("text")) {
                                val text = item.getString("text")
                                paint.textSize = item.getInt("size").toFloat()
                                paint.isFakeBoldText = true
                                paint.textScaleX = 1f
                                paint.textScaleX = minOf(1f, width / paint.measureText(text).coerceAtLeast(1f))
                                canvas.drawText(text, x, y, paint)
                            } else canvas.drawRect(x, y, x + width, y + item.getInt("height"), paint)
                        }
                        requireNotNull(context.contentResolver.openOutputStream(uri, "wt")).use {
                            check(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it))
                        }
                    } finally { bitmap.recycle() }
                    promise.resolve(true)
                } catch (e: Exception) { promise.reject("SAVE", e) }
            }.start()
        }
    }

    init {
        context.addActivityEventListener(results)
        context.addLifecycleEventListener(this)
    }

    @ReactMethod
    fun saveReport(json: String, promise: Promise) {
        main.post {
            if (export != null) { promise.reject("BUSY", "正在保存"); return@post }
            try {
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "image/png"
                    putExtra(Intent.EXTRA_TITLE, "nightfall-${System.currentTimeMillis()}.png")
                }
                export = json to promise
                requireNotNull(context.currentActivity).startActivityForResult(intent, saveRequest)
            } catch (e: Exception) { export = null; promise.reject("SAVE", e) }
        }
    }

    private fun finish(id: Int, success: Boolean) {
        if (id != generation) return
        generation++
        engine?.stop()
        engine?.shutdown()
        engine = null
        reading?.resolve(success)
        reading = null
    }

    @ReactMethod
    fun speak(text: String, rate: Double, promise: Promise) {
        main.post {
            finish(generation, true)
            val id = generation
            reading = promise
            try {
                engine = TextToSpeech(context) { status -> main.post { play(id, status, text, rate) } }
                main.postDelayed({ finish(id, false) }, 120000L)
            } catch (_: Exception) { finish(id, false) }
        }
    }

    private fun play(id: Int, status: Int, text: String, rate: Double) {
        if (id != generation) return
        try {
            check(status == TextToSpeech.SUCCESS)
            val tts = requireNotNull(engine)
            val voice = tts.voices.filter {
                it.locale.language == "zh" && !it.isNetworkConnectionRequired &&
                    TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features.orEmpty()
            }.maxByOrNull { if (it.locale.country == "CN") 1 else 0 } ?: error("无本机中文语音")
            check(tts.setVoice(voice) == TextToSpeech.SUCCESS && tts.voice == voice)
            check(tts.setSpeechRate(rate.coerceIn(0.75, 1.25).toFloat()) == TextToSpeech.SUCCESS)
            tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(utteranceId: String?) {}
                override fun onDone(utteranceId: String?) { main.post { finish(id, true) } }
                override fun onError(utteranceId: String?) { main.post { finish(id, false) } }
            })
            check(tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id.toString()) == TextToSpeech.SUCCESS)
        } catch (_: Exception) { finish(id, false) }
    }

    @ReactMethod fun stop() { main.post { finish(generation, true) } }
    override fun onHostPause() { finish(generation, true) }
    override fun onHostDestroy() { finish(generation, true) }
    override fun onHostResume() {}
    override fun invalidate() {
        context.removeActivityEventListener(results)
        context.removeLifecycleEventListener(this)
        main.post { finish(generation, true); export = null }
        super.invalidate()
    }
}
