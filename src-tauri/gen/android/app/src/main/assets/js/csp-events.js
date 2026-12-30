// =========================================================================
// FocusPulse Strict-CSP Declarative Event Delegation Dispatcher
// Eliminates all inline on*= event handlers and eval/Function execution.
// =========================================================================
(function (globalScope) {
    'use strict';

    const ALLOWED_DIRECT_GLOBALS = new Set([
        'addCourseFromOnboarding',
        'addHabitFromOnboarding',
        'addNewCategory',
        'addNewSubcategory',
        'addTaskFromOnboarding',
        'addWorkspaceTodo',
        'applyAvatarCropAndSave',
        'applyLiquidGlass',
        'applyPresetAvatarBackground',
        'archiveCompletedTaskNow',
        'autoDeriveRestDaysFromPlans',
        'cancelAiAction',
        'cancelAvatarCropModal',
        'cancelAvatarPresetChange',
        'changeHabitWeekOffset',
        'changeUiScale',
        'chooseCustomSelectOption',
        'clearProfileAvatar',
        'clearSampleCoursesInOnboarding',
        'closeAccountModal',
        'closeActivityRibbonModal',
        'closeAddHabitModal',
        'closeBetaModal',
        'closeCategoryManagerModal',
        'closeCommandPalette',
        'closeDeleteAccountModal',
        'closeDeleteHabitModal',
        'closeDetailedAchievementsScreen',
        'closeFlowArcDetailedReport',
        'closeFlowArcModal',
        'closeFpConfirmDialog',
        'closeGoogleExternalAuthModal',
        'closeGuestBackupPromptModal',
        'closeGuideModal',
        'closeInstallAppModal',
        'closePomodoroMiniPlayer',
        'closeScheduleModal',
        'closeSettingsModal',
        'closeShareModal',
        'closeTaskViewModal',
        'completeWaterIntakeGoal',
        'confirmAiAction',
        'confirmAvatarPresetChange',
        'confirmProceedGuestToLogin',
        'confirmRemoveAccountFromDevice',
        'confirmRemoveGuestProfile',
        'continueAsGuest',
        'continueToDashboard',
        'copyCurrentShareText',
        'copyFlowArcDetailedReportText',
        'copyGoogleAuthLink',
        'copyQuote',
        'cycleLogoColorMode',
        'deleteCategory',
        'deleteCourseById',
        'deleteSchedule',
        'deleteSubcategory',
        'deleteTask',
        'deleteTaskFromHistory',
        'dismissAiInteractiveFlow',
        'downloadLatestFocusPulseRelease',
        'downloadShareCardImage',
        'editFlowActiveTask',
        'editSchedule',
        'editTask',
        'executeCommandPaletteItem',
        'expandFromMiniPlayer',
        'exportData',
        'filterTasksByCourseFromSidebar',
        'finalizeMultiItemCollection',
        'finishOnboardingAndEnterApp',
        'firebaseLoginGoogle',
        'firebaseLogout',
        'flipAvatarCropHorizontal',
        'flowSetQuickDuration',
        'flowSkipInterval',
        'flowToggleBreathingGuide',
        'flowToggleTimer',
        'fpCloseWindow',
        'fpMaximizeWindow',
        'fpMinimizeWindow',
        'fpOnboardingBackFromAuth',
        'goOnboardingBack',
        'goOnboardingNext',
        'handleAccountCourseSubmit',
        'handleAccountSubmit',
        'handleAddHabitSubmit',
        'handleAiAddAllBasicHabitsPick',
        'handleAiAddAllExtraHabitsPick',
        'handleAiAssignmentPick',
        'handleAiChatSubmit',
        'handleAiCompleteAssignmentTask',
        'handleAiCourseColorPick',
        'handleAiCourseEditModePick',
        'handleAiCourseSelectClick',
        'handleAiMultiItemPick',
        'handleAiPresetHabitPick',
        'handleAiReminderCustomDatePick',
        'handleAiReminderCustomDateSkip',
        'handleAiReminderCustomStart',
        'handleAiReminderCustomTimePick',
        'handleAiReminderCustomTimeSkip',
        'handleAiReminderWhenPick',
        'handleAiSaveAnswerToNotes',
        'handleAiSettingPick',
        'handleAiStartAddNewCourse',
        'handleAiThemePick',
        'handleBellNotificationToggle',
        'handleCourseManagerSubmit',
        'handleInlineProfileSave',
        'handleInlineTaskSubmit',
        'handleOnboardingForgotSubmit',
        'handleOnboardingGrantNotifications',
        'handleOnboardingSignInSubmit',
        'handleOnboardingSignUpSubmit',
        'handleOnboardingSkipNotifications',
        'handleOnboardingStepANameInput',
        'handleProfileAvatarUpload',
        'handleScheduleSubmit',
        'handleSettingsSearch',
        'handleTaskCategoryChange',
        'handleTaskSearchInput',
        'highlightTaskRow',
        'importData',
        'linkEmailForListedGuest',
        'logCustomWaterMl',
        'logWaterGlass',
        'loginListedGuestProfile',
        'miniCloseWindow',
        'miniExpandToMainApp',
        'miniSendAction',
        'navigateBack',
        'navigateForward',
        'openAddHabitModal',
        'openBetaModal',
        'openCategoryManagerModal',
        'openCommandPalette',
        'openCourseSettingsSection',
        'openCreatorGitHub',
        'openDesktopExeMiniWindow',
        'openDetailedAchievementsScreen',
        'openEditHabitModal',
        'openFlowArcDetailedReport',
        'openFlowArcDetailedShare',
        'openFlowArcModal',
        'openFocItGitHub',
        'openGoogleAuthExternal',
        'openGoogleExternalAuthModal',
        'openGuideModal',
        'openInlineReminderForm',
        'openInstallAppModal',
        'openOnboardingAuthScreen',
        'openPomodoroMiniPlayer',
        'openPomodoroView',
        'openQuickAppearanceModal',
        'openScheduleModal',
        'openSettingsModal',
        'openShareModal',
        'openTagReasonModal',
        'playNotificationChime',
        'playUiSound',
        'promptDeleteAccountModal',
        'promptDeleteHabit',
        'quickAddInstantTask',
        'quickSignInLastAccount',
        'reloadAppView',
        'rememberLastUsedTaskCategory',
        'removeCourseFromOnboarding',
        'removeHabitFromOnboarding',
        'removeTaskFromOnboarding',
        'removeWaterGlass',
        'renderCommandPaletteResults',
        'renderOnboardingWizardStep',
        'resetAccountCourseForm',
        'resetAiChatView',
        'resetAvatarCropTransform',
        'resetCourseManagerForm',
        'resetUiScale',
        'restoreTaskFromHistory',
        'rotateAvatarCrop',
        'rotateQuote',
        'saveFlowInlineTask',
        'saveInlinePomoSettings',
        'saveInlineWaterSettings',
        'scrollAiQuickChips',
        'scrollCoursesListOneRowDown',
        'scrollHorizontalStrip',
        'scrollTaskListOneRowDown',
        'selectCommandPaletteItem',
        'selectCourseFormColor',
        'selectFlowTaskTarget',
        'selectHabitColor',
        'selectHabitEmoji',
        'selectInlineTaskCourse',
        'selectOnboardingStudyPlanPreset',
        'selectPomoPreset',
        'selectPresetAvatar',
        'selectRecentUploadedAvatar',
        'sendQuickAiPrompt',
        'sendTestNotification',
        'setAccentColor',
        'setAccentColorLive',
        'setAccountStatsPeriod',
        'setFlowArcReportTab',
        'setFlowArcSectionPage',
        'setHabitCategoryFilter',
        'setLandingFlowArcSlide',
        'setMobileOnboardingEntryStage',
        'setPomoQuickMinutes',
        'setShareStatsPeriod',
        'setSolidTheme',
        'setSurfaceMode',
        'setTaskCategoryFilter',
        'setTaskCourseFilter',
        'setTaskFilter',
        'setTimerMode',
        'setUiScaleDirect',
        'shareHabitProgress',
        'skipStartupAnimationNow',
        'skipToNextInterval',
        'startEditCourse',
        'startEditCourseFromAccount',
        'stepAvatarCropZoom',
        'stepDashboardHeatmapMobileMonths',
        'stepDashboardHeatmapYear',
        'stepFlowArcModalSlide',
        'stepFlowArcSectionPage',
        'stepLandingFlowArcSlide',
        'stepUiScale',
        'switchAppView',
        'switchQuickTab',
        'switchSettingsTab',
        'switchToSignUpFromBackupModal',
        'syncNowFromProfile',
        'toggleAutoUpdateOnStartup',
        'toggleDarkMode',
        'toggleExeCloseToTray',
        'toggleExeRunAtStartup',
        'toggleFlowFullscreen',
        'toggleFlowState',
        'toggleHabitDayCheck',
        'toggleInAppPopups',
        'toggleLiquidGlassEffect',
        'toggleMobileDashboardIdentity',
        'toggleMobileProfileAchievements',
        'toggleMobileQuickAddExpand',
        'toggleMobileTaskSearchExpand',
        'toggleObPasswordVisibility',
        'toggleObTaskCourseVisibility',
        'toggleOnboardingIsStudying',
        'toggleOnboardingNotifChannel',
        'toggleOnboardingPopupSwitch',
        'toggleOnboardingRestDay',
        'toggleOnboardingSoundSwitch',
        'toggleOnboardingStudyPlan',
        'toggleOnboardingWaterReminders',
        'togglePerformanceMode',
        'togglePomoInlineSettings',
        'toggleQuickHabitSuggestion',
        'toggleQuickPersonalTaskChip',
        'toggleQuickSubjectChip',
        'toggleScheduledRestDay',
        'toggleSoundEffects',
        'toggleStreakFeature',
        'toggleTaskComplete',
        'toggleTaskHistoryView',
        'toggleTaskInlineForm',
        'toggleTimer',
        'toggleWaterInlineSettings',
        'toggleWorkspace',
        'triggerDirectImageShare',
        'triggerInstallPlatformAction',
        'triggerManualUpdateCheck',
        'triggerNativeOrSystemShare',
        'triggerProfileAvatarFilePicker',
        'tryGooglePopupDirect',
        'updateAccountCourseFormAvatarPreview',
        'updateAiQuickChipsSliderControls',
        'updateAvatarCropZoom',
        'updateCourseFormAvatarPreview',
        'updateCoursesListScrollDownIndicator',
        'updateHabitTargetFromOnboarding',
        'updateHabitTargetLabel',
        'updateHorizontalSliderControls',
        'updateTaskListScrollDownIndicator',
        'viewTask'
    ]);

    const SPECIAL_ADAPTERS = Object.create(null);

    SPECIAL_ADAPTERS.benchoAuthSetTab = function (tab) {
        globalScope.BenchoAuthModal?.setTab?.(tab);
    };
    SPECIAL_ADAPTERS.benchoAuthUpdatePasswordStrength = function (val) {
        globalScope.BenchoAuthModal?.updatePasswordStrength?.(val);
    };
    SPECIAL_ADAPTERS.benchoAuthSubmitPrimary = function () {
        globalScope.BenchoAuthModal?.submitPrimaryAuth?.();
    };
    SPECIAL_ADAPTERS.benchoOtpVerify = function () {
        globalScope.BenchoOtp?.verify?.();
    };
    SPECIAL_ADAPTERS.cancelActiveGoogleAuth = function () {
        if (typeof globalScope._fpActiveGoogleCancelFn === 'function') {
            globalScope._fpActiveGoogleCancelFn();
        }
    };
    SPECIAL_ADAPTERS.triggerImportFileInput = function () {
        document.getElementById('import-file-input')?.click();
    };
    SPECIAL_ADAPTERS.removeParentElement = function (_ev, el) {
        el?.parentElement?.remove();
    };
    SPECIAL_ADAPTERS.downloadUpdateAndDismissChime = function (_ev, el) {
        if (typeof globalScope.downloadLatestFocusPulseRelease === 'function') {
            globalScope.downloadLatestFocusPulseRelease();
        }
        el?.closest('#fp-update-available-chime')?.remove();
    };
    SPECIAL_ADAPTERS.openTasksAndQuickForm = function () {
        if (typeof globalScope.switchAppView === 'function') {
            globalScope.switchAppView('tasks');
        }
        setTimeout(() => {
            if (typeof globalScope.toggleTaskInlineForm === 'function') {
                globalScope.toggleTaskInlineForm(true);
            }
        }, 120);
    };
    SPECIAL_ADAPTERS.previewPomodoroAlarm = function () {
        if (typeof globalScope.playTimerAlarmSequence === 'function') {
            globalScope.playTimerAlarmSequence();
        }
        if (typeof globalScope.showNotification === 'function') {
            globalScope.showNotification('Pomodoro Alarm Preview', 'Playing Pomodoro completion chime sequence.', 'timer', false);
        }
    };
    SPECIAL_ADAPTERS.resetTaskFiltersAndRender = function () {
        globalScope.currentTaskCourseFilter = 'all';
        globalScope.currentTaskCategoryFilter = 'all';
        if (typeof globalScope.renderTasksList === 'function') {
            globalScope.renderTasksList();
        }
    };
    SPECIAL_ADAPTERS.openGuestLinkSignupFromProfile = function () {
        globalScope._fpGuestLinkIntent = true;
        if (typeof globalScope.openOnboardingAuthScreen === 'function') {
            globalScope.openOnboardingAuthScreen('signup', 'profile');
        }
    };
    SPECIAL_ADAPTERS.toggleAndHighlightTask = function (taskId, _ev, el) {
        if (typeof globalScope.toggleTaskComplete === 'function') {
            globalScope.toggleTaskComplete(taskId);
        }
        const row = el?.closest ? el.closest('[id^="task-row-"]') : null;
        if (row && typeof globalScope.highlightTaskRow === 'function') {
            globalScope.highlightTaskRow(row);
        }
    };
    SPECIAL_ADAPTERS.submitAiReminderCustomDate = function (fallbackDate) {
        const val = document.getElementById('ai-rem-custom-date-input')?.value || fallbackDate;
        if (typeof globalScope.handleAiReminderCustomDatePick === 'function') {
            globalScope.handleAiReminderCustomDatePick(val);
        }
    };
    SPECIAL_ADAPTERS.submitAiReminderCustomTime = function (fallbackTime) {
        const val = document.getElementById('ai-rem-custom-time-input')?.value || fallbackTime;
        if (typeof globalScope.handleAiReminderCustomTimePick === 'function') {
            globalScope.handleAiReminderCustomTimePick(val);
        }
    };
    SPECIAL_ADAPTERS.selectPomoPresetAndOpenSettings = function (name, focusM, shortM, longM, cycles) {
        if (typeof globalScope.selectPomoPreset === 'function') {
            globalScope.selectPomoPreset(name, focusM, shortM, longM, cycles);
        }
        if (typeof globalScope.switchAppView === 'function') {
            globalScope.switchAppView('home');
        }
        if (typeof globalScope.togglePomoInlineSettings === 'function') {
            globalScope.togglePomoInlineSettings(true);
        }
    };

    function readArgs(el, ev, isThen) {
        const prefix = isThen ? 'data-fp-then-arg' : 'data-fp-arg';
        const typesAttr = el.getAttribute(isThen ? 'data-fp-then-argtypes' : 'data-fp-argtypes');
        const types = typesAttr ? typesAttr.split(',') : [];
        const args = [];
        for (let i = 0; i < 8; i++) {
            const raw = el.getAttribute(prefix + i);
            if (raw === null) break;
            const t = types[i] || 'str';
            if (t === '$ev') args.push(ev);
            else if (t === '$el') args.push(el);
            else if (t === '$val') args.push(el.value);
            else if (t === 'num') args.push(Number(raw));
            else if (t === 'bool') args.push(raw === 'true');
            else args.push(raw);
        }
        return args;
    }

    function invokeSafeAction(actionName, args, ev, el) {
        if (!actionName || actionName === '__proto__' || actionName === 'constructor' || actionName === 'prototype') return;
        if (SPECIAL_ADAPTERS[actionName]) {
            if (actionName === 'removeParentElement' || actionName === 'downloadUpdateAndDismissChime') {
                SPECIAL_ADAPTERS[actionName](ev, el);
            } else if (actionName === 'toggleAndHighlightTask') {
                SPECIAL_ADAPTERS[actionName](args[0], ev, el);
            } else {
                SPECIAL_ADAPTERS[actionName](...args);
            }
            return;
        }
        if (!ALLOWED_DIRECT_GLOBALS.has(actionName)) return;
        const fn = globalScope[actionName];
        if (typeof fn === 'function') {
            fn(...args);
        }
    }

    function dispatchOnElement(el, attrName, ev) {
        const action = el.getAttribute(attrName);
        if (!action) return;
        const args = readArgs(el, ev, false);
        invokeSafeAction(action, args, ev, el);
        if (attrName === 'data-fp-click' || attrName === 'data-fp-change' || attrName === 'data-fp-input') {
            const thenAction = el.getAttribute('data-fp-then');
            if (thenAction) {
                const thenArgs = readArgs(el, ev, true);
                invokeSafeAction(thenAction, thenArgs, ev, el);
            }
        }
    }

    document.addEventListener('click', (ev) => {
        let cur = ev.target instanceof Element ? ev.target : null;
        while (cur) {
            if (cur.hasAttribute('data-fp-prevent')) {
                ev.preventDefault();
            }
            const backdropFn = cur.getAttribute('data-fp-backdrop-close');
            if (backdropFn && ev.target === cur) {
                invokeSafeAction(backdropFn, readArgs(cur, ev, false), ev, cur);
            }
            if (cur.hasAttribute('data-fp-click')) {
                dispatchOnElement(cur, 'data-fp-click', ev);
            }
            if (cur.hasAttribute('data-fp-stop')) {
                ev.stopPropagation();
                break;
            }
            cur = cur.parentElement;
        }
    });

    document.addEventListener('change', (ev) => {
        const el = ev.target instanceof Element ? ev.target.closest('[data-fp-change]') : null;
        if (el) dispatchOnElement(el, 'data-fp-change', ev);
    });

    document.addEventListener('input', (ev) => {
        const el = ev.target instanceof Element ? ev.target : null;
        if (!el) return;
        const upperMode = el.getAttribute('data-fp-upper');
        if (upperMode === '1' && typeof el.value === 'string') {
            el.value = el.value.toUpperCase();
        } else if (upperMode === '2' && typeof el.value === 'string') {
            el.value = el.value.toUpperCase().slice(0, 2);
        }
        const inputTarget = el.closest('[data-fp-input]');
        if (inputTarget) dispatchOnElement(inputTarget, 'data-fp-input', ev);
    });

    document.addEventListener('submit', (ev) => {
        const form = ev.target instanceof Element ? ev.target.closest('[data-fp-submit]') : null;
        if (form) dispatchOnElement(form, 'data-fp-submit', ev);
    });

    document.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter') return;
        const el = ev.target instanceof Element ? ev.target.closest('[data-fp-enter]') : null;
        if (el) {
            ev.preventDefault();
            dispatchOnElement(el, 'data-fp-enter', ev);
        }
    });

    document.addEventListener('mouseenter', (ev) => {
        const el = ev.target instanceof Element ? ev.target : null;
        if (!el) return;
        if (el.getAttribute('data-fp-hover-pause') === 'landingFlowArc') {
            globalScope._pauseLandingFlowArc = true;
        }
        if (el.hasAttribute('data-fp-hover-action')) {
            dispatchOnElement(el, 'data-fp-hover-action', ev);
        }
    }, true);

    document.addEventListener('mouseleave', (ev) => {
        const el = ev.target instanceof Element ? ev.target : null;
        if (!el) return;
        if (el.getAttribute('data-fp-hover-pause') === 'landingFlowArc') {
            globalScope._pauseLandingFlowArc = false;
        }
    }, true);

    document.addEventListener('error', (ev) => {
        const el = ev.target;
        if (el && el.tagName === 'IMG' && el.dataset && el.dataset.fpFallbackSrc) {
            const fb = String(el.dataset.fpFallbackSrc);
            delete el.dataset.fpFallbackSrc;
            if (fb.startsWith('assets/') && !fb.includes('..')) {
                el.src = fb;
            }
        }
    }, true);

    function bindScrollHandlers(rootNode) {
        const scope = (rootNode && rootNode.querySelectorAll) ? rootNode : document;
        const targets = [];
        if (scope instanceof Element && scope.hasAttribute('data-fp-scroll')) {
            targets.push(scope);
        }
        scope.querySelectorAll('[data-fp-scroll]').forEach((el) => targets.push(el));
        targets.forEach((el) => {
            if (el.__fpScrollBound) return;
            el.__fpScrollBound = true;
            el.addEventListener('scroll', (ev) => {
                dispatchOnElement(el, 'data-fp-scroll', ev);
            }, { passive: true });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => bindScrollHandlers(document));
    } else {
        bindScrollHandlers(document);
    }

    if (typeof MutationObserver !== 'undefined') {
        const obs = new MutationObserver((mutations) => {
            for (const m of mutations) {
                for (const node of m.addedNodes) {
                    if (node && node.nodeType === 1) bindScrollHandlers(node);
                }
            }
        });
        const attachObs = () => {
            if (document.body) obs.observe(document.body, { childList: true, subtree: true });
        };
        if (document.body) attachObs();
        else document.addEventListener('DOMContentLoaded', attachObs);
    }

    globalScope.FP_CSP_ALLOWED_ACTIONS = ALLOWED_DIRECT_GLOBALS;
    globalScope.FP_CSP_SPECIAL_ADAPTERS = Object.keys(SPECIAL_ADAPTERS);
})(window);
