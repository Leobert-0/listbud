package com.listbud.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NotificationSettingsPlugin.class); // must come before super.onCreate()
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
