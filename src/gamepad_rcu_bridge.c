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
#include <sys/types.h>
#include <time.h>
#include <unistd.h>

#ifndef BTN_SOUTH
#define BTN_SOUTH 0x130
#endif
#ifndef BTN_EAST
#define BTN_EAST 0x131
#endif
#ifndef BTN_TL
#define BTN_TL 0x136
#endif
#ifndef BTN_TR
#define BTN_TR 0x137
#endif
#ifndef BTN_SELECT
#define BTN_SELECT 0x13a
#endif
#ifndef BTN_MODE
#define BTN_MODE 0x13c
#endif
#ifndef BTN_THUMBR
#define BTN_THUMBR 0x13e
#endif
#ifndef BTN_WEST
#define BTN_WEST 0x133
#endif
#ifndef BTN_LEFT
#define BTN_LEFT 0x110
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
#ifndef BTN_TL2
#define BTN_TL2 0x138
#endif
#ifndef BTN_TR2
#define BTN_TR2 0x139
#endif
#ifndef KEY_CHANNELUP
#define KEY_CHANNELUP 402
#endif
#ifndef KEY_CHANNELDOWN
#define KEY_CHANNELDOWN 403
#endif
#ifndef KEY_BACK
#define KEY_BACK 158
#endif
#ifndef KEY_LG_BACK
#define KEY_LG_BACK 412
#endif
#ifndef KEY_HOMEPAGE
#define KEY_HOMEPAGE 172
#endif

static int find_lge_rcu_evdev(char *out_path, size_t out_sz) {
    char path[64], name[128];
    for (int i = 0; i < 32; i++) {
        snprintf(path, sizeof(path), "/dev/input/event%d", i);
        int fd = open(path, O_RDWR | O_NONBLOCK);
        if (fd < 0) continue;
        memset(name, 0, sizeof(name));
        if (ioctl(fd, EVIOCGNAME(sizeof(name) - 1), name) >= 0) {
            if (strcmp(name, "LGE RCU") == 0) {
                if (out_path) snprintf(out_path, out_sz, "%s", path);
                return fd;
            }
        }
        close(fd);
    }
    return -1;
}

static void emit_ev(int fd, uint16_t type, uint16_t code, int32_t value) {
    struct input_event ev;
    memset(&ev, 0, sizeof(ev));
    gettimeofday(&ev.time, NULL);
    ev.type = type;
    ev.code = code;
    ev.value = value;
    (void)write(fd, &ev, sizeof(ev));
}

static void rcu_tap_key(int rcu_fd, uint16_t keycode) {
    if (rcu_fd < 0 || !keycode) return;
    emit_ev(rcu_fd, EV_KEY, keycode, 1);
    emit_ev(rcu_fd, EV_SYN, SYN_REPORT, 0);
    usleep(35000);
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
    return 0;
}

static int find_gamepad_evdev(const char *rcu_path, char *bound_path, size_t bound_len, int *abs_x_mid, int *abs_x_dz, int *abs_y_mid, int *abs_y_dz) {
    char path[64], name[128];
    for (int i = 0; i < 32; i++) {
        snprintf(path, sizeof(path), "/dev/input/event%d", i);
        int fd = open(path, O_RDONLY | O_NONBLOCK);
        if (fd < 0) continue;
        memset(name, 0, sizeof(name));
        if (ioctl(fd, EVIOCGNAME(sizeof(name) - 1), name) >= 0 && is_gamepad_name(name)) {
            struct input_absinfo ax, ay;
            *abs_x_mid = 32768; *abs_x_dz = 16000;
            *abs_y_mid = 32768; *abs_y_dz = 16000;
            if (ioctl(fd, EVIOCGABS(ABS_X), &ax) == 0 && ax.maximum > ax.minimum) {
                *abs_x_mid = (ax.maximum + ax.minimum) / 2;
                *abs_x_dz = (ax.maximum - ax.minimum) / 3;
            }
            if (ioctl(fd, EVIOCGABS(ABS_Y), &ay) == 0 && ay.maximum > ay.minimum) {
                *abs_y_mid = (ay.maximum + ay.minimum) / 2;
                *abs_y_dz = (ay.maximum - ay.minimum) / 3;
            }
            snprintf(bound_path, bound_len, "%s", path);
            FILE *lf = fopen("/tmp/gamepad_rcu.log", "w");
            if (lf) {
                fprintf(lf, "rcu=%s bound=%s name=%s x_mid=%d y_mid=%d\n", rcu_path, path, name, *abs_x_mid, *abs_y_mid);
                fclose(lf);
            }
            return fd;
        }
        close(fd);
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

static void launch_home(void) {
    if (access("/media/developer/apps/usr/palm/applications/org.webos.smartlauncher/appinfo.json", F_OK) == 0) {
        run_luna("luna://com.webos.applicationManager/launch", "{\"id\":\"org.webos.smartlauncher\"}");
    } else {
        run_luna("luna://com.webos.applicationManager/launch", "{\"id\":\"com.webos.app.home\"}");
    }
}

static int64_t now_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (int64_t)ts.tv_sec * 1000LL + ts.tv_nsec / 1000000LL;
}

static int find_mrcu_evdev(char *out_path, size_t out_len, int *max_x, int *max_y) {
    char path[64], name[128];
    *max_x = 1919; *max_y = 1079;
    for (int i = 0; i < 32; i++) {
        snprintf(path, sizeof(path), "/dev/input/event%d", i);
        int fd = open(path, O_WRONLY | O_NONBLOCK);
        if (fd < 0) continue;
        memset(name, 0, sizeof(name));
        if (ioctl(fd, EVIOCGNAME(sizeof(name) - 1), name) >= 0 && strstr(name, "LGE M-RCU") != NULL) {
            struct input_absinfo ax, ay;
            if (ioctl(fd, EVIOCGABS(ABS_X), &ax) == 0 && ax.maximum > 0) *max_x = ax.maximum;
            if (ioctl(fd, EVIOCGABS(ABS_Y), &ay) == 0 && ay.maximum > 0) *max_y = ay.maximum;
            snprintf(out_path, out_len, "%s", path);
            return fd;
        }
        close(fd);
    }
    return -1;
}

static void mrcu_move(int mrcu_fd, int x, int y) {
    if (mrcu_fd < 0) return;
    emit_ev(mrcu_fd, EV_ABS, ABS_X, x);
    emit_ev(mrcu_fd, EV_ABS, ABS_Y, y);
    emit_ev(mrcu_fd, EV_SYN, SYN_REPORT, 0);
}

static void mrcu_click(int mrcu_fd) {
    if (mrcu_fd < 0) return;
    emit_ev(mrcu_fd, EV_KEY, BTN_LEFT, 1);
    emit_ev(mrcu_fd, EV_SYN, SYN_REPORT, 0);
    usleep(18000);
    emit_ev(mrcu_fd, EV_KEY, BTN_LEFT, 0);
    emit_ev(mrcu_fd, EV_SYN, SYN_REPORT, 0);
}

int main(void) {
    signal(SIGCHLD, SIG_IGN);

    char rcu_path[64] = {0};
    char mrcu_path[64] = {0};
    int rcu_fd = -1;
    int mrcu_fd = -1;
    int mrcu_max_x = 1919, mrcu_max_y = 1079;
    while (rcu_fd < 0) {
        rcu_fd = find_lge_rcu_evdev(rcu_path, sizeof(rcu_path));
        if (rcu_fd < 0) sleep(1);
    }
    mrcu_fd = find_mrcu_evdev(mrcu_path, sizeof(mrcu_path), &mrcu_max_x, &mrcu_max_y);

    int ev_fd = -1;
    char bound_path[64] = {0};
    int x_mid = 32768, x_dz = 16000, y_mid = 32768, y_dz = 16000;
    int prev_sx = 0, prev_sy = 0;
    int prev_lt = 0, prev_rt = 0;
    float ptr_x = mrcu_max_x * 0.5f, ptr_y = mrcu_max_y * 0.5f;
    float rs_x = 0.0f, rs_y = 0.0f;
    int64_t last_ptr_ms = 0;
    uint16_t held_key = 0;
    int64_t held_next_rep = 0;
    int64_t last_pause_check = 0;
    int64_t last_dev_check = 0;
    int paused = 0;

    while (1) {
        if (ev_fd < 0) {
            ev_fd = find_gamepad_evdev(rcu_path, bound_path, sizeof(bound_path), &x_mid, &x_dz, &y_mid, &y_dz);
            if (ev_fd < 0) {
                held_key = 0;
                usleep(700000);
                continue;
            }
            prev_sx = 0; prev_sy = 0;
            prev_lt = 0; prev_rt = 0;
            last_dev_check = now_ms();
        }

        int64_t t = now_ms();
        if (t - last_dev_check >= 2000) {
            last_dev_check = t;
            struct stat st_path, st_fd;
            if (stat(bound_path, &st_path) != 0 || fstat(ev_fd, &st_fd) != 0 || st_path.st_ino != st_fd.st_ino) {
                if (held_key) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
                close(ev_fd);
                ev_fd = -1;
                continue;
            }
        }
        if (t - last_pause_check >= 400) {
            paused = is_bridge_paused();
            last_pause_check = t;
            if (paused && held_key) {
                rcu_key_state(rcu_fd, held_key, 0);
                held_key = 0;
            }
        }

        struct pollfd pfd = { .fd = ev_fd, .events = POLLIN };
        int pr = poll(&pfd, 1, 20);
        if (pr < 0) {
            if (errno == EINTR) continue;
            if (held_key) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
            close(ev_fd); ev_fd = -1;
            continue;
        }

        t = now_ms();
        if (!paused && held_key && t >= held_next_rep) {
            rcu_key_state(rcu_fd, held_key, 2);
            held_next_rep = t + 45;
        }
        if (!paused && mrcu_fd >= 0 && (rs_x != 0.0f || rs_y != 0.0f) && (t - last_ptr_ms >= 16)) {
            last_ptr_ms = t;
            float speed = 28.0f;
            ptr_x += rs_x * (rs_x < 0 ? -rs_x : rs_x) * speed;
            ptr_y += rs_y * (rs_y < 0 ? -rs_y : rs_y) * speed;
            if (ptr_x < 0.0f) ptr_x = 0.0f;
            if (ptr_y < 0.0f) ptr_y = 0.0f;
            if (ptr_x > (float)mrcu_max_x) ptr_x = (float)mrcu_max_x;
            if (ptr_y > (float)mrcu_max_y) ptr_y = (float)mrcu_max_y;
            mrcu_move(mrcu_fd, (int)ptr_x, (int)ptr_y);
        }
        if (pr == 0) continue;

        if (pfd.revents & (POLLERR | POLLHUP | POLLNVAL)) {
            if (held_key) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
            close(ev_fd); ev_fd = -1;
            continue;
        }

        struct input_event ev;
        while (read(ev_fd, &ev, sizeof(ev)) == (ssize_t)sizeof(ev)) {
            if (paused) continue;

            if (ev.type == EV_ABS) {
                if (ev.code == ABS_HAT0X) {
                    uint16_t k = (ev.value < 0) ? KEY_LEFT : (ev.value > 0 ? KEY_RIGHT : 0);
                    if (held_key && held_key != k) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
                    if (k && held_key != k) { rcu_key_state(rcu_fd, k, 1); held_key = k; held_next_rep = t + 200; }
                } else if (ev.code == ABS_HAT0Y) {
                    uint16_t k = (ev.value < 0) ? KEY_UP : (ev.value > 0 ? KEY_DOWN : 0);
                    if (held_key && held_key != k) { rcu_key_state(rcu_fd, held_key, 0); held_key = 0; }
                    if (k && held_key != k) { rcu_key_state(rcu_fd, k, 1); held_key = k; held_next_rep = t + 200; }
                } else if (ev.code == ABS_X) {
                    int dir = (ev.value < x_mid - x_dz) ? -1 : ((ev.value > x_mid + x_dz) ? 1 : 0);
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
                } else if (ev.code == ABS_Y) {
                    int dir = (ev.value < y_mid - y_dz) ? -1 : ((ev.value > y_mid + y_dz) ? 1 : 0);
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
                } else if (ev.code == ABS_Z || ev.code == ABS_RX) {
                    float v = (float)(ev.value - x_mid) / (float)(x_mid > 0 ? x_mid : 32768);
                    rs_x = (v > 0.18f || v < -0.18f) ? v : 0.0f;
                } else if (ev.code == ABS_RZ || ev.code == ABS_RY) {
                    float v = (float)(ev.value - y_mid) / (float)(y_mid > 0 ? y_mid : 32768);
                    rs_y = (v > 0.18f || v < -0.18f) ? v : 0.0f;
                } else if (ev.code == ABS_BRAKE) {
                    if (ev.value > 512 && !prev_lt) { prev_lt = 1; rcu_tap_key(rcu_fd, KEY_CHANNELDOWN); }
                    else if (ev.value < 200) { prev_lt = 0; }
                } else if (ev.code == ABS_GAS) {
                    if (ev.value > 512 && !prev_rt) { prev_rt = 1; rcu_tap_key(rcu_fd, KEY_CHANNELUP); }
                    else if (ev.value < 200) { prev_rt = 0; }
                }
            } else if (ev.type == EV_KEY && ev.value == 1) {
                if (ev.code == BTN_SOUTH) {
                    rcu_tap_key(rcu_fd, KEY_ENTER);
                } else if (ev.code == BTN_THUMBR || ev.code == BTN_WEST) {
                    mrcu_click(mrcu_fd);
                } else if (ev.code == BTN_EAST || ev.code == KEY_BACK || ev.code == BTN_SELECT) {
                    rcu_tap_key(rcu_fd, KEY_LG_BACK);
                } else if (ev.code == BTN_MODE || ev.code == KEY_HOMEPAGE) {
                    launch_home();
                } else if (ev.code == BTN_TL) {
                    run_luna("luna://com.webos.audio/volumeDown", "{}");
                } else if (ev.code == BTN_TR) {
                    run_luna("luna://com.webos.audio/volumeUp", "{}");
                } else if (ev.code == BTN_TL2) {
                    rcu_tap_key(rcu_fd, KEY_CHANNELDOWN);
                } else if (ev.code == BTN_TR2) {
                    rcu_tap_key(rcu_fd, KEY_CHANNELUP);
                }
            }
        }
    }
    return 0;
}
