/*
 * gamepad_rcu_bridge.c
 * Translates Bluetooth gamepad events (/dev/input/js*) into LG webOS RCU keys (/dev/input/eventX "LGE RCU")
 * when RetroArch is NOT running and /tmp/gamepad_rcu_disabled does not exist.
 *
 * Uses Linux Joystick API (/dev/input/js*) so it works reliably even after cold boots
 * where /dev/input/eventX nodes may return ENODEV.
 *
 * Cross-compile:
 *   zig cc -target arm-linux-gnueabi -O2 -s gamepad_rcu_bridge.c -o gamepad_rcu_bridge
 */

#define _GNU_SOURCE
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <linux/input.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <unistd.h>

#ifndef KEY_ENTER
#define KEY_ENTER 28
#endif
#ifndef KEY_UP
#define KEY_UP 103
#endif
#ifndef KEY_PAGEUP
#define KEY_PAGEUP 104
#endif
#ifndef KEY_PAGEDOWN
#define KEY_PAGEDOWN 109
#endif
#ifndef KEY_LEFT
#define KEY_LEFT 105
#endif
#ifndef KEY_RIGHT
#define KEY_RIGHT 106
#endif
#ifndef KEY_DOWN
#define KEY_DOWN 108
#endif
#ifndef KEY_YELLOW
#define KEY_YELLOW 400
#endif
#ifndef KEY_BLUE
#define KEY_BLUE 401
#endif
#ifndef KEY_CHANNELUP
#define KEY_CHANNELUP 402
#endif
#ifndef KEY_CHANNELDOWN
#define KEY_CHANNELDOWN 403
#endif
#ifndef KEY_POWER
#define KEY_POWER 116
#endif
#ifndef KEY_LG_BACK
#define KEY_LG_BACK 412
#endif

#define JS_EVENT_BUTTON 0x01
#define JS_EVENT_AXIS   0x02
#define JS_EVENT_INIT   0x80

#define JSIOCGNAME(len) _IOC(_IOC_READ, 'j', 0x13, len)
#define JSIOCGAXMAP  _IOR('j', 0x32, uint8_t[64])
#define JSIOCGBTNMAP _IOR('j', 0x34, uint16_t[512])

#ifndef BTN_SOUTH
#define BTN_SOUTH 0x130
#endif
#ifndef BTN_EAST
#define BTN_EAST 0x131
#endif
#ifndef BTN_NORTH
#define BTN_NORTH 0x133
#endif
#ifndef BTN_WEST
#define BTN_WEST 0x134
#endif
#ifndef BTN_TL
#define BTN_TL 0x136
#endif
#ifndef BTN_TR
#define BTN_TR 0x137
#endif
#ifndef BTN_TL2
#define BTN_TL2 0x138
#endif
#ifndef BTN_TR2
#define BTN_TR2 0x139
#endif
#ifndef BTN_SELECT
#define BTN_SELECT 0x13a
#endif
#ifndef BTN_START
#define BTN_START 0x13b
#endif
#ifndef BTN_MODE
#define BTN_MODE 0x13c
#endif
#ifndef BTN_THUMBL
#define BTN_THUMBL 0x13d
#endif
#ifndef BTN_THUMBR
#define BTN_THUMBR 0x13e
#endif
#ifndef BTN_LEFT
#define BTN_LEFT 0x110
#endif
#ifndef KEY_BACK
#define KEY_BACK 158
#endif
#ifndef KEY_HOMEPAGE
#define KEY_HOMEPAGE 172
#endif
#ifndef ABS_X
#define ABS_X 0x00
#endif
#ifndef ABS_Y
#define ABS_Y 0x01
#endif
#ifndef ABS_Z
#define ABS_Z 0x02
#endif
#ifndef ABS_RX
#define ABS_RX 0x03
#endif
#ifndef ABS_RY
#define ABS_RY 0x04
#endif
#ifndef ABS_RZ
#define ABS_RZ 0x05
#endif
#ifndef ABS_GAS
#define ABS_GAS 0x09
#endif
#ifndef ABS_BRAKE
#define ABS_BRAKE 0x0a
#endif
#ifndef ABS_HAT0X
#define ABS_HAT0X 0x10
#endif
#ifndef ABS_HAT0Y
#define ABS_HAT0Y 0x11
#endif

struct js_event {
    uint32_t time;
    int16_t value;
    uint8_t type;
    uint8_t number;
};

static int64_t now_ms(void) {
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return (int64_t)tv.tv_sec * 1000LL + (tv.tv_usec / 1000LL);
}

static void write_tester_event(const char *label, int64_t ts) {
    FILE *f = fopen("/tmp/gamepad_tester_state", "w");
    if (f) {
        fprintf(f, "%s|%lld\n", label, (long long)ts);
        fclose(f);
    }
}

static int is_sony = 0;

static int detect_sony_profile(int js_fd) {
    char name[128];
    memset(name, 0, sizeof(name));
    if (ioctl(js_fd, JSIOCGNAME(sizeof(name) - 1), name) < 0) return 0;
    if (strstr(name, "Xbox") != NULL || strstr(name, "XBOX") != NULL || strstr(name, "Microsoft") != NULL) {
        return 0;
    }
    return (strcmp(name, "Wireless Controller") == 0 ||
            strstr(name, "DualSense") != NULL ||
            strstr(name, "Sony") != NULL ||
            strstr(name, "PLAYSTATION") != NULL ||
            strstr(name, "DualShock") != NULL) ? 1 : 0;
}

static const char *button_label(uint16_t bcode, uint8_t num, int is_sony) {
    if (is_sony) {
        switch (bcode) {
            case BTN_SOUTH: return "Cross (X)";
            case BTN_EAST: return "Circle (O)";
            case BTN_NORTH: return "Triangle";
            case BTN_WEST: return "Square";
            case BTN_TL: return "L1";
            case BTN_TR: return "R1";
            case BTN_TL2: return "L2";
            case BTN_TR2: return "R2";
            case BTN_SELECT: return "Share / Create";
            case BTN_START: return "Options";
            case BTN_MODE:
            case KEY_HOMEPAGE: return "PS Button";
            case BTN_THUMBL: return "L3 (Left Stick)";
            case BTN_THUMBR: return "R3 (Right Stick)";
            case KEY_BACK: return "Back";
            default: break;
        }
    }
    switch (bcode) {
        case BTN_SOUTH: return "A";
        case BTN_EAST: return "B";
        case BTN_NORTH: return "X";
        case BTN_WEST: return "Y";
        case BTN_TL: return "LB";
        case BTN_TR: return "RB";
        case BTN_TL2: return "LT";
        case BTN_TR2: return "RT";
        case BTN_SELECT: return "Select / View";
        case BTN_START: return "Start / Menu";
        case BTN_MODE:
        case KEY_HOMEPAGE: return "Guide / Home";
        case BTN_THUMBL: return "L3 (Left Stick)";
        case BTN_THUMBR: return "R3 (Right Stick)";
        case KEY_BACK: return "Back";
        default: {
            static char buf[32];
            snprintf(buf, sizeof(buf), "Button #%u", (unsigned)num);
            return buf;
        }
    }
}

static void emit_ev(int fd, uint16_t type, uint16_t code, int32_t val) {
    struct input_event ev;
    memset(&ev, 0, sizeof(ev));
    gettimeofday(&ev.time, NULL);
    ev.type = type;
    ev.code = code;
    ev.value = val;
    ssize_t r = write(fd, &ev, sizeof(ev));
    (void)r;
}

static void rcu_tap_key(int rcu_fd, uint16_t keycode) {
    emit_ev(rcu_fd, EV_KEY, keycode, 1);
    emit_ev(rcu_fd, EV_SYN, SYN_REPORT, 0);
    usleep(12000);
    emit_ev(rcu_fd, EV_KEY, keycode, 0);
    emit_ev(rcu_fd, EV_SYN, SYN_REPORT, 0);
}

static void rcu_key_state(int rcu_fd, uint16_t keycode, int32_t val) {
    emit_ev(rcu_fd, EV_KEY, keycode, val);
    emit_ev(rcu_fd, EV_SYN, SYN_REPORT, 0);
}

static int is_bridge_paused(void) {
    if (access("/tmp/gamepad_rcu_disabled", F_OK) == 0) return 1;
    DIR *d = opendir("/proc");
    if (!d) return 0;
    struct dirent *ent;
    char path[280], comm[64];
    int found = 0;
    while ((ent = readdir(d)) != NULL) {
        if (ent->d_name[0] < '0' || ent->d_name[0] > '9') continue;
        snprintf(path, sizeof(path), "/proc/%s/comm", ent->d_name);
        int fd = open(path, O_RDONLY);
        if (fd < 0) continue;
        ssize_t n = read(fd, comm, sizeof(comm) - 1);
        close(fd);
        if (n > 0) {
            comm[n] = '\0';
            if (strncmp(comm, "retroarch", 9) == 0) {
                found = 1;
                break;
            }
        }
    }
    closedir(d);
    return found;
}

static int is_gamepad_name(const char *name) {
    if (strstr(name, "LGE")) return 0;
    if (strstr(name, "Xbox")) return 1;
    if (strstr(name, "Wireless Controller")) return 1;
    if (strstr(name, "Gamepad")) return 1;
    if (strstr(name, "8BitDo")) return 1;
    if (strstr(name, "DualSense")) return 1;
    if (strstr(name, "Pro Controller")) return 1;
    return 0;
}

static int find_lge_rcu_evdev(char *out_path, size_t out_len) {
    char sys_path[96], path[64], name[128];
    for (int i = 0; i < 32; i++) {
        snprintf(sys_path, sizeof(sys_path), "/sys/class/input/event%d/device/name", i);
        FILE *nf = fopen(sys_path, "r");
        if (!nf) continue;
        memset(name, 0, sizeof(name));
        if (!fgets(name, sizeof(name) - 1, nf)) { fclose(nf); continue; }
        fclose(nf);
        if (strstr(name, "LGE RCU") == NULL) continue;
        snprintf(path, sizeof(path), "/dev/input/event%d", i);
        int fd = open(path, O_WRONLY | O_NONBLOCK);
        if (fd >= 0) {
            snprintf(out_path, out_len, "%s", path);
            return fd;
        }
    }
    return -1;
}

static int find_gamepad_js(const char *rcu_path, char *bound_path, size_t bound_len, char *bound_mac, size_t mac_len) {
    char sys_path[96], path[64], name[128];
    bound_mac[0] = '\0';
    for (int i = 0; i < 16; i++) {
        snprintf(sys_path, sizeof(sys_path), "/sys/class/input/js%d/device/name", i);
        FILE *nf = fopen(sys_path, "r");
        if (!nf) continue;
        memset(name, 0, sizeof(name));
        if (!fgets(name, sizeof(name) - 1, nf)) { fclose(nf); continue; }
        fclose(nf);
        size_t nl = strlen(name);
        while (nl > 0 && (name[nl - 1] == '\n' || name[nl - 1] == '\r')) name[--nl] = '\0';
        if (!is_gamepad_name(name)) continue;

        snprintf(path, sizeof(path), "/dev/input/js%d", i);
        int fd = open(path, O_RDONLY | O_NONBLOCK);
        if (fd < 0) continue;

        snprintf(sys_path, sizeof(sys_path), "/sys/class/input/js%d/device/uniq", i);
        FILE *uf = fopen(sys_path, "r");
        if (uf) {
            if (fgets(bound_mac, mac_len - 1, uf)) {
                size_t ml = strlen(bound_mac);
                while (ml > 0 && (bound_mac[ml - 1] == '\n' || bound_mac[ml - 1] == '\r')) bound_mac[--ml] = '\0';
            }
            fclose(uf);
        }

        snprintf(bound_path, bound_len, "%s", path);
        FILE *lf = fopen("/tmp/gamepad_rcu.log", "w");
        if (lf) {
            fprintf(lf, "rcu=%s bound=%s name=%s mac=%s\n", rcu_path, path, name, bound_mac);
            fclose(lf);
        }
        return fd;
    }
    return -1;
}

static void run_luna(const char *uri, const char *payload) {
    pid_t p = fork();
    if (p == 0) {
        int devnull = open("/dev/null", O_RDWR);
        if (devnull >= 0) {
            dup2(devnull, 0); dup2(devnull, 1); dup2(devnull, 2);
            if (devnull > 2) close(devnull);
        }
        execl("/usr/bin/luna-send", "luna-send", "-n", "1", uri, payload, (char *)NULL);
        _exit(127);
    }
}

static void notify_toast(const char *msg) {
    const char *icon = "/media/developer/apps/usr/palm/applications/org.webos.gamepadmanager/icon.png";
    char payload[512];
    if (access(icon, F_OK) == 0) {
        snprintf(payload, sizeof(payload),
            "{\"sourceId\":\"org.webos.gamepadmanager\",\"iconUrl\":\"%s\",\"message\":\"%s\"}",
            icon, msg);
    } else {
        snprintf(payload, sizeof(payload),
            "{\"sourceId\":\"org.webos.gamepadmanager\",\"message\":\"%s\"}",
            msg);
    }
    run_luna("luna://com.webos.notification/createToast", payload);
}

static void notify_ready(void) {
    notify_toast("Controlador Bluetooth pronto!");
}

static void mac_to_bt2(const char *uniq_mac, char *out_mac, size_t out_len) {
    out_mac[0] = '\0';
    if (!uniq_mac || strlen(uniq_mac) < 17) return;
    unsigned int b[6];
    if (sscanf(uniq_mac, "%x:%x:%x:%x:%x:%x", &b[0], &b[1], &b[2], &b[3], &b[4], &b[5]) == 6) {
        snprintf(out_mac, out_len, "%02x:%02x:%02x:%02x:%02x:%02x",
            b[5], b[4], b[3], b[2], b[1], b[0]);
    }
}

static void disconnect_gamepad_bt(const char *mac) {
    char bt2_mac[32];
    mac_to_bt2(mac, bt2_mac, sizeof(bt2_mac));
    if (bt2_mac[0]) {
        char payload[128];
        snprintf(payload, sizeof(payload), "{\"address\":\"%s\"}", bt2_mac);
        run_luna("luna://com.webos.service.bluetooth2/hid/disconnect", payload);
        run_luna("luna://com.webos.service.bluetooth2/gatt/disconnect", payload);
    }
    notify_toast("Controle desconectado por inatividade (2 min)");
}

static void reconnect_gamepad_bt(const char *bt2_mac) {
    if (!bt2_mac || strlen(bt2_mac) < 17) return;
    char payload[128];
    snprintf(payload, sizeof(payload), "{\"address\":\"%s\"}", bt2_mac);
    run_luna("luna://com.webos.service.bluetooth2/hid/connect", payload);
}

static void launch_home(void) {
    if (access("/media/developer/apps/usr/palm/applications/org.webos.smartlauncher/appinfo.json", F_OK) == 0) {
        run_luna("luna://com.webos.applicationManager/launch", "{\"id\":\"org.webos.smartlauncher\"}");
    } else {
        run_luna("luna://com.webos.applicationManager/launch", "{\"id\":\"com.webos.app.home\"}");
    }
}

int main(void) {
    signal(SIGCHLD, SIG_IGN);

    char rcu_path[64] = {0};
    int rcu_fd = -1;
    while (rcu_fd < 0) {
        rcu_fd = find_lge_rcu_evdev(rcu_path, sizeof(rcu_path));
        if (rcu_fd < 0) sleep(1);
    }

    int js_fd = -1;
    char bound_path[64] = {0};
    char bound_mac[32] = {0};
    char last_bt2_mac[32] = {0};
    uint8_t axmap[64];
    uint16_t btnmap[512];
    memset(axmap, 0, sizeof(axmap));
    memset(btnmap, 0, sizeof(btnmap));
    int prev_sx = 0, prev_sy = 0;
    int prev_lt = 0, prev_rt = 0;
    uint16_t held_key = 0;
    int64_t held_next_rep = 0;
    int64_t last_pause_check = 0;
    int64_t last_activity_ms = now_ms();
    int64_t next_reconnect_ms = 0;
    int64_t guide_down_ms = 0;
    int guide_power_sent = 0;
    const int64_t IDLE_DISCONNECT_MS = 120000LL; /* 2 minutes */
    const int64_t GUIDE_POWER_HOLD_MS = 3000LL;  /* 3 seconds */
    int paused = 0;
    int emustation = 0;

    while (1) {
        if (js_fd < 0) {
            js_fd = find_gamepad_js(rcu_path, bound_path, sizeof(bound_path), bound_mac, sizeof(bound_mac));
            if (js_fd < 0) {
                held_key = 0;
                guide_down_ms = 0;
                guide_power_sent = 0;
                int64_t now = now_ms();
                if (last_bt2_mac[0] != '\0' && now >= next_reconnect_ms) {
                    reconnect_gamepad_bt(last_bt2_mac);
                    next_reconnect_ms = now + 7000LL; /* Try reconnecting every 7s when controller turns back on */
                }
                usleep(700000);
                continue;
            }
            mac_to_bt2(bound_mac, last_bt2_mac, sizeof(last_bt2_mac));
            memset(axmap, 0, sizeof(axmap));
            memset(btnmap, 0, sizeof(btnmap));
            ioctl(js_fd, JSIOCGAXMAP, axmap);
            ioctl(js_fd, JSIOCGBTNMAP, btnmap);
            is_sony = detect_sony_profile(js_fd);
            prev_sx = 0; prev_sy = 0;
            prev_lt = 0; prev_rt = 0;
            last_activity_ms = now_ms();
            notify_ready();
        }

        int64_t t = now_ms();
        static int tester = 0;
        if (t - last_pause_check >= 400) {
            paused = is_bridge_paused();
            emustation = (access("/tmp/gamepad_emustation_active", F_OK) == 0);
            tester = (access("/tmp/gamepad_tester_active", F_OK) == 0);
            last_pause_check = t;
            if (paused) {
                last_activity_ms = t; /* Never auto-disconnect while RetroArch is running */
                guide_down_ms = 0;
                guide_power_sent = 0;
                if (held_key) {
                    rcu_key_state(rcu_fd, held_key, 0);
                    held_key = 0;
                }
            } else if (emustation || tester) {
                last_activity_ms = t; /* Never auto-disconnect while EmuStation or Tester is active */
            } else if (!held_key && bound_mac[0] != '\0' && (t - last_activity_ms >= IDLE_DISCONNECT_MS)) {
                disconnect_gamepad_bt(bound_mac);
                close(js_fd);
                js_fd = -1;
                bound_mac[0] = '\0';
                next_reconnect_ms = now_ms() + 45000LL; /* Wait 45s so Xbox controller powers off cleanly before listening again */
                sleep(8);
                continue;
            }
        }

        struct pollfd pfd = { .fd = js_fd, .events = POLLIN };
        int pr = poll(&pfd, 1, 20);
        if (pr < 0) {
            if (errno == EINTR) continue;
            if (held_key) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
            close(js_fd); js_fd = -1;
            continue;
        }

        t = now_ms();
        if (!paused && held_key && t >= held_next_rep) {
            rcu_key_state(rcu_fd, held_key, 2);
            held_next_rep = t + 45;
        }
        if (!paused && guide_down_ms > 0 && !guide_power_sent && (t - guide_down_ms >= GUIDE_POWER_HOLD_MS)) {
            guide_power_sent = 1;
            notify_toast("Desligando TV...");
            rcu_tap_key(rcu_fd, KEY_POWER);
        }
        if (pr == 0) continue;

        if (pfd.revents & (POLLERR | POLLHUP | POLLNVAL)) {
            if (held_key) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
            close(js_fd); js_fd = -1;
            continue;
        }

        struct js_event ev;
        while (read(js_fd, &ev, sizeof(ev)) == (ssize_t)sizeof(ev)) {
            if (paused) continue;
            if (ev.type & JS_EVENT_INIT) continue;
            if (ev.type == JS_EVENT_BUTTON) {
                last_activity_ms = t;
            } else if (ev.type == JS_EVENT_AXIS && ev.number < 64) {
                uint8_t ac = axmap[ev.number];
                if (ac == ABS_BRAKE || ac == ABS_GAS) {
                    if (ev.value > 8000) last_activity_ms = t;
                } else if (ev.value > 10000 || ev.value < -10000) {
                    last_activity_ms = t;
                }
            }

            if (ev.type == JS_EVENT_AXIS && ev.number < 64) {
                uint8_t code = axmap[ev.number];
                if (tester) {
                    char abuf[64];
                    if (code == ABS_HAT0X && ev.value != 0) {
                        write_tester_event(ev.value < 0 ? "D-Pad Left" : "D-Pad Right", t);
                    } else if (code == ABS_HAT0Y && ev.value != 0) {
                        write_tester_event(ev.value < 0 ? "D-Pad Up" : "D-Pad Down", t);
                    } else if (code == ABS_X && (ev.value < -12000 || ev.value > 12000)) {
                        snprintf(abuf, sizeof(abuf), "Left Stick %s (%d%%)", ev.value < 0 ? "Left" : "Right", (int)(ev.value * 100 / 32767));
                        write_tester_event(abuf, t);
                    } else if (code == ABS_Y && (ev.value < -12000 || ev.value > 12000)) {
                        snprintf(abuf, sizeof(abuf), "Left Stick %s (%d%%)", ev.value < 0 ? "Up" : "Down", (int)(ev.value * 100 / 32767));
                        write_tester_event(abuf, t);
                    } else if (is_sony && code == ABS_RX && ev.value > 4000) {
                        snprintf(abuf, sizeof(abuf), "L2 Trigger (%d%%)", (int)((ev.value + 32767) * 100 / 65534));
                        write_tester_event(abuf, t);
                    } else if (is_sony && code == ABS_RY && ev.value > 4000) {
                        snprintf(abuf, sizeof(abuf), "R2 Trigger (%d%%)", (int)((ev.value + 32767) * 100 / 65534));
                        write_tester_event(abuf, t);
                    } else if ((code == ABS_Z || (!is_sony && code == ABS_RX)) && (ev.value < -12000 || ev.value > 12000)) {
                        snprintf(abuf, sizeof(abuf), "Right Stick %s (%d%%)", ev.value < 0 ? "Left" : "Right", (int)(ev.value * 100 / 32767));
                        write_tester_event(abuf, t);
                    } else if ((code == ABS_RZ || (!is_sony && code == ABS_RY)) && (ev.value < -12000 || ev.value > 12000)) {
                        snprintf(abuf, sizeof(abuf), "Right Stick %s (%d%%)", ev.value < 0 ? "Up" : "Down", (int)(ev.value * 100 / 32767));
                        write_tester_event(abuf, t);
                    } else if (code == ABS_BRAKE && ev.value > 4000) {
                        snprintf(abuf, sizeof(abuf), "LT Trigger (%d%%)", (int)((ev.value + 32767) * 100 / 65534));
                        write_tester_event(abuf, t);
                    } else if (code == ABS_GAS && ev.value > 4000) {
                        snprintf(abuf, sizeof(abuf), "RT Trigger (%d%%)", (int)((ev.value + 32767) * 100 / 65534));
                        write_tester_event(abuf, t);
                    }
                }
                if (code == ABS_HAT0X) {
                    uint16_t k = (ev.value < -10000) ? KEY_LEFT : (ev.value > 10000 ? KEY_RIGHT : 0);
                    if (held_key && held_key != k) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
                    if (k && held_key != k) { rcu_key_state(rcu_fd, k, 1); held_key = k; held_next_rep = t + 200; }
                } else if (code == ABS_HAT0Y) {
                    uint16_t k = (ev.value < -10000) ? KEY_UP : (ev.value > 10000 ? KEY_DOWN : 0);
                    if (held_key && held_key != k) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
                    if (k && held_key != k) { rcu_key_state(rcu_fd, k, 1); held_key = k; held_next_rep = t + 200; }
                } else if (code == ABS_X) {
                    int dir = (ev.value < -16000) ? -1 : ((ev.value > 16000) ? 1 : 0);
                    if (dir != prev_sx) {
                        prev_sx = dir;
                        uint16_t k = (dir < 0) ? KEY_LEFT : (dir > 0 ? KEY_RIGHT : 0);
                        if (held_key && held_key != k && (held_key == KEY_LEFT || held_key == KEY_RIGHT)) {
                            rcu_key_state(rcu_fd, held_key, 0); held_key = 0;
                        }
                        if (k) {
                            if (held_key && held_key != k) rcu_key_state(rcu_fd, held_key, 0);
                            rcu_key_state(rcu_fd, k, 1); held_key = k; held_next_rep = t + 200;
                        }
                    }
                } else if (code == ABS_Y) {
                    int dir = (ev.value < -16000) ? -1 : ((ev.value > 16000) ? 1 : 0);
                    if (dir != prev_sy) {
                        prev_sy = dir;
                        uint16_t k = (dir < 0) ? KEY_UP : (dir > 0 ? KEY_DOWN : 0);
                        if (held_key && held_key != k && (held_key == KEY_UP || held_key == KEY_DOWN)) {
                            rcu_key_state(rcu_fd, held_key, 0); held_key = 0;
                        }
                        if (k) {
                            if (held_key && held_key != k) rcu_key_state(rcu_fd, held_key, 0);
                            rcu_key_state(rcu_fd, k, 1); held_key = k; held_next_rep = t + 200;
                        }
                    }
                } else if (code == ABS_BRAKE || (is_sony && code == ABS_RX)) {
                    if (!emustation && !tester) {
                        if (ev.value > 8000 && !prev_lt) { prev_lt = 1; rcu_tap_key(rcu_fd, KEY_CHANNELDOWN); }
                        else if (ev.value < -8000) { prev_lt = 0; }
                    }
                } else if (code == ABS_GAS || (is_sony && code == ABS_RY)) {
                    if (!emustation && !tester) {
                        if (ev.value > 8000 && !prev_rt) { prev_rt = 1; rcu_tap_key(rcu_fd, KEY_CHANNELUP); }
                        else if (ev.value < -8000) { prev_rt = 0; }
                    }
                }
            } else if (ev.type == JS_EVENT_BUTTON && ev.value == 1) {
                uint16_t bcode = btnmap[ev.number];
                if (tester) {
                    write_tester_event(button_label(bcode, ev.number, is_sony), t);
                }
                if (bcode == BTN_SOUTH) {
                    rcu_tap_key(rcu_fd, KEY_ENTER);
                } else if (bcode == BTN_EAST || bcode == KEY_BACK) {
                    rcu_tap_key(rcu_fd, KEY_LG_BACK);
                } else if (bcode == BTN_NORTH) {
                    if (!tester) rcu_tap_key(rcu_fd, KEY_BLUE);
                } else if (bcode == BTN_WEST) {
                    if (!tester) rcu_tap_key(rcu_fd, KEY_YELLOW);
                } else if (bcode == BTN_SELECT || bcode == BTN_START) {
                    if (!emustation && !tester) run_luna("luna://com.webos.applicationManager/launch", "{\"id\":\"com.palm.app.settings\"}");
                } else if (bcode == BTN_TL) {
                    if (tester) { /* test only, no TV volume */ }
                    else if (emustation) rcu_tap_key(rcu_fd, KEY_PAGEUP);
                    else run_luna("luna://com.webos.audio/volumeDown", "{}");
                } else if (bcode == BTN_TR) {
                    if (tester) { /* test only, no TV volume */ }
                    else if (emustation) rcu_tap_key(rcu_fd, KEY_PAGEDOWN);
                    else run_luna("luna://com.webos.audio/volumeUp", "{}");
                } else if (bcode == BTN_TL2) {
                    if (!emustation && !tester) rcu_tap_key(rcu_fd, KEY_CHANNELDOWN);
                } else if (bcode == BTN_TR2) {
                    if (!emustation && !tester) rcu_tap_key(rcu_fd, KEY_CHANNELUP);
                } else if (bcode == BTN_THUMBL) {
                    if (!emustation && !tester) run_luna("luna://com.webos.applicationManager/launch", "{\"id\":\"com.retroarch.webos\"}");
                } else if (bcode == BTN_MODE || bcode == KEY_HOMEPAGE) {
                    if (!emustation && !tester) {
                        guide_down_ms = t;
                        guide_power_sent = 0;
                    }
                }
            } else if (ev.type == JS_EVENT_BUTTON && ev.value == 0) {
                uint16_t bcode = btnmap[ev.number];
                if (bcode == BTN_MODE || bcode == KEY_HOMEPAGE) {
                    if (!emustation && !tester && guide_down_ms > 0 && !guide_power_sent) {
                        launch_home();
                    }
                    guide_down_ms = 0;
                    guide_power_sent = 0;
                }
            }
        }
    }
    return 0;
}
