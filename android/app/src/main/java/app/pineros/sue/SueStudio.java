package app.pineros.sue;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.provider.CalendarContract;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SueStudio")
public class SueStudio extends Plugin {
    @PluginMethod
    public void compose(PluginCall call) {
        String title = call.getString("title");
        Long start = call.getLong("start");
        Long end = call.getLong("end");
        if (title == null || start == null || end == null || end <= start) {
            call.reject("Fecha no válida.");
            return;
        }
        Intent editor = new Intent(Intent.ACTION_INSERT)
                .setData(CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.Events.TITLE, title)
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start.longValue())
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end.longValue())
                .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, call.getBoolean("allDay", false).booleanValue());
        try {
            getActivity().startActivity(editor);
            JSObject result = new JSObject();
            result.put("status", "opened");
            call.resolve(result);
        } catch (ActivityNotFoundException error) {
            call.reject("No se encontró una aplicación de calendario.");
        }
    }
}
