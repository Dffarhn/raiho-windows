#include <node_api.h>
#include <windows.h>
#include <objbase.h>
#include <shobjidl_core.h>

static napi_value MoveWindowToCurrentDesktop(napi_env env, napi_callback_info info) {
  napi_status status;
  size_t argc = 1;
  napi_value argv[1];
  status = napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
  if (status != napi_ok || argc < 1) {
    napi_get_undefined(env, &argv[0]);
    return argv[0];
  }

  napi_valuetype type;
  status = napi_typeof(env, argv[0], &type);
  if (status != napi_ok || (type != napi_number && type != napi_object)) {
    napi_value result;
    napi_get_boolean(env, false, &result);
    return result;
  }

  int64_t hwnd_val = 0;
  if (type == napi_number) {
    status = napi_get_value_int64(env, argv[0], &hwnd_val);
  } else {
    void* data = nullptr;
    size_t len = 0;
    status = napi_get_buffer_info(env, argv[0], &data, &len);
    if (status == napi_ok && data && len >= sizeof(HWND)) {
      hwnd_val = (int64_t)(*(HWND*)data);
    }
  }
  if (status != napi_ok || hwnd_val == 0) {
    napi_value result;
    napi_get_boolean(env, false, &result);
    return result;
  }

  HWND target = (HWND)(void*)hwnd_val;
  if (!IsWindow(target)) {
    napi_value result;
    napi_get_boolean(env, false, &result);
    return result;
  }

  HRESULT hr = CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
  if (FAILED(hr) && hr != RPC_E_CHANGED_MODE) {
    napi_value result;
    napi_get_boolean(env, false, &result);
    return result;
  }

  IVirtualDesktopManager* vdm = nullptr;
  hr = CoCreateInstance(CLSID_VirtualDesktopManager, nullptr, CLSCTX_ALL,
                        IID_IVirtualDesktopManager, (void**)&vdm);
  if (FAILED(hr) || !vdm) {
    CoUninitialize();
    napi_value result;
    napi_get_boolean(env, false, &result);
    return result;
  }

  HWND foreground = GetForegroundWindow();
  GUID desktopId = {0};
  if (foreground && IsWindow(foreground)) {
    hr = vdm->GetWindowDesktopId(foreground, &desktopId);
  }
  if (FAILED(hr) || (desktopId.Data1 == 0 && desktopId.Data2 == 0 && desktopId.Data3 == 0)) {
    vdm->Release();
    CoUninitialize();
    napi_value result;
    napi_get_boolean(env, false, &result);
    return result;
  }

  hr = vdm->MoveWindowToDesktop(target, desktopId);
  vdm->Release();
  CoUninitialize();

  napi_value result;
  napi_get_boolean(env, SUCCEEDED(hr), &result);
  return result;
}

static napi_value Init(napi_env env, napi_value exports) {
  napi_value fn;
  napi_create_function(env, "moveWindowToCurrentDesktop", NAPI_AUTO_LENGTH,
                       MoveWindowToCurrentDesktop, nullptr, &fn);
  napi_set_named_property(env, exports, "moveWindowToCurrentDesktop", fn);
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, Init)
