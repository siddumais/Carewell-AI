import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    Box, Typography, Button, Paper, CircularProgress, Alert, CardMedia,
    Chip, LinearProgress, Grid, Divider
} from '@mui/material';
import { ArrowLeft, Camera, RefreshCw, CheckCircle, PlayCircle, Zap, Target, Clock, Flame } from 'lucide-react';
import { Pose, POSE_CONNECTIONS } from '@mediapipe/pose';
import { Camera as MediaPipeCamera } from '@mediapipe/camera_utils';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { useAuth } from '../context/AuthContext';
import { updateStats } from '../services/api';

// ─── Angle Calculation Utility ───
const calculateAngle = (a, b, c) => {
    const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
    let angle = Math.abs(radians * (180 / Math.PI));
    if (angle > 180) angle = 360 - angle;
    return angle;
};

// ─── Exercise Demo Content ───
const EXERCISE_DEMOS = {
    'squats':           { cues: ['Feet shoulder-width apart', 'Chest up, back straight', 'Lower until thighs are parallel to floor', 'Push through heels to stand'] },
    'push-ups':         { cues: ['Hands slightly wider than shoulders', 'Body in a straight line head-to-heel', 'Lower chest to just above ground', 'Push up fully extending arms'] },
    'lunges':           { cues: ['Step forward with one foot', 'Lower back knee toward ground', 'Front knee stays above ankle', 'Push through front heel to return'] },
    'overhead_press':   { cues: ['Feet shoulder-width, core tight', 'Press arms overhead until fully extended', 'Lower back to shoulder height', 'Keep wrists aligned over elbows'] },
    'deadlifts':        { cues: ['Hinge at hips, not the waist', 'Keep back flat throughout', 'Drive hips forward to stand tall', 'Control the weight on the way down'] },
    'jumping_jacks':    { cues: ['Start with feet together, arms at sides', 'Jump feet out wide while raising arms overhead', 'Jump back to start position', 'Keep a steady rhythm'] },
    'high_knees':       { cues: ['Run in place lifting knees to hip level', 'Keep torso upright', 'Pump arms in sync with legs', 'Land softly on the balls of your feet'] },
    'mountain_climbers':{ cues: ['Start in high plank position', 'Drive one knee toward chest', 'Alternate legs quickly', 'Keep hips level throughout'] },
    'burpees':          { cues: ['Stand → squat → kick feet back to plank', 'Do a push-up (optional)', 'Jump feet to hands', 'Explode upward with a jump at the top'] },
    'glute_bridges':    { cues: ['Lie on back, knees bent, feet flat', 'Drive hips up squeezing glutes', 'Hold at top for a moment', 'Lower slowly back to ground'] },
    'calf_raises':      { cues: ['Stand with feet hip-width apart', 'Rise onto balls of feet as high as possible', 'Pause at top', 'Lower slowly back down'] },
    'plank':            { cues: ['Forearms on ground, elbows under shoulders', 'Body forms a straight line head-to-heel', 'Squeeze core and glutes throughout', 'Breathe steadily — hold for time'] },
    'wall_push_ups':    { cues: ["Stand arm's length from wall", 'Place hands on wall shoulder-width apart', 'Lean in bending elbows', 'Push back to start'] },
    'tricep_dips':      { cues: ['Hands on edge of chair/bench behind you', 'Lower body by bending elbows to 90°', 'Keep back close to the chair', 'Push up to fully extend arms'] },
    'march_in_place':   { cues: ['Lift knees alternately to hip height', 'Swing arms naturally', 'Keep a steady pace', 'Land softly on the balls of your feet'] },
    'arm_circles':      { cues: ['Extend arms to sides at shoulder height', 'Make small circles forward', 'Gradually increase circle size', 'Reverse direction halfway through'] },
    'step_touches':     { cues: ['Step one foot out to the side', 'Bring the other foot to meet it', 'Alternate sides in a rhythmic motion', 'Keep arms moving for balance'] },
    'jump_rope':        { cues: ['Keep elbows close to your sides', 'Jump on the balls of your feet', 'Turn the rope with your wrists', 'Keep a consistent rhythm'] },
    'jump_squats':      { cues: ['Start in squat position, thighs parallel', 'Explode upward jumping as high as you can', 'Land softly bending knees to absorb impact', 'Go straight back into next squat'] },
};
const getDemoContent = (name) => {
    if (!name) return EXERCISE_DEMOS['squats'];
    const key = name.toLowerCase().replace(/\s+/g, '_');
    for (const [k, v] of Object.entries(EXERCISE_DEMOS)) {
        if (key.includes(k) || k.includes(key.split('_')[0])) return v;
    }
    return { cues: ['Follow proper form', 'Keep core engaged', 'Breathe steadily', 'Move with control'] };
};

// ─── Exercise Analysis Engine ───
const EXERCISE_ANALYZERS = {
    'squats': {
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
            const leftShoulder = lm[11];
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
            const avgKneeAngle = (leftKneeAngle + rightKneeAngle) / 2;
            const leftBackAngle = calculateAngle(leftShoulder, leftHip, leftKnee);
            const backStraight = leftBackAngle > 150;
            let feedback = '', isGoodForm = true, phase = 'standing';
            if (avgKneeAngle < 100) {
                phase = 'down';
                if (avgKneeAngle < 60) { feedback = '⚠️ Too deep! Rise slightly to protect your knees.'; isGoodForm = false; }
                else if (!backStraight) { feedback = '⚠️ Keep your back straight! Chest up.'; isGoodForm = false; }
                else { feedback = '✅ Great squat depth! Push through your heels.'; }
            } else if (avgKneeAngle > 160) { phase = 'up'; feedback = '🔄 Lower down — bend knees to 90°.'; }
            else { phase = 'mid'; feedback = '↕️ Keep going — go deeper for full squat.'; }
            return { feedback, isGoodForm, phase, angle: avgKneeAngle };
        },
        repThreshold: { down: 100, up: 160 }
    },
    'push-ups': {
        analyze: (lm) => {
            const leftShoulder = lm[11], leftElbow = lm[13], leftWrist = lm[15];
            const rightShoulder = lm[12], rightElbow = lm[14], rightWrist = lm[16];
            const leftHip = lm[23];
            const leftElbowAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
            const rightElbowAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
            const avgElbowAngle = (leftElbowAngle + rightElbowAngle) / 2;
            const bodyAngle = calculateAngle(leftShoulder, leftHip, lm[25]);
            const bodyAligned = bodyAngle > 155;
            let feedback = '', isGoodForm = true, phase = 'up';
            if (avgElbowAngle < 90) {
                phase = 'down';
                if (!bodyAligned) { feedback = '⚠️ Keep body in a straight line — don\'t sag hips!'; isGoodForm = false; }
                else { feedback = '✅ Perfect depth! Push back up now.'; }
            } else if (avgElbowAngle > 155) { phase = 'up'; feedback = '🔄 Lower your chest to the ground.'; }
            else { phase = 'mid'; feedback = '↕️ Go lower — chest should nearly touch ground.'; }
            return { feedback, isGoodForm, phase, angle: avgElbowAngle };
        },
        repThreshold: { down: 90, up: 155 }
    },
    'lunges': {
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
            const frontKneeAngle = Math.min(leftKneeAngle, rightKneeAngle);
            let feedback = '', isGoodForm = true, phase = 'up';
            if (frontKneeAngle < 100) {
                phase = 'down';
                if (frontKneeAngle < 70) { feedback = '⚠️ Knee too far forward — don\'t go past your toes!'; isGoodForm = false; }
                else { feedback = '✅ Good lunge depth! Keep torso upright.'; }
            } else if (frontKneeAngle > 155) { phase = 'up'; feedback = '🔄 Step forward and lower into lunge.'; }
            else { phase = 'mid'; feedback = '↕️ Lower your back knee closer to ground.'; }
            return { feedback, isGoodForm, phase, angle: frontKneeAngle };
        },
        repThreshold: { down: 100, up: 155 }
    },
    'overhead_press': {
        analyze: (lm) => {
            const leftShoulder = lm[11], leftElbow = lm[13], leftWrist = lm[15];
            const rightShoulder = lm[12], rightElbow = lm[14], rightWrist = lm[16];
            const leftAngle = calculateAngle(lm[23], leftShoulder, leftElbow);
            const rightAngle = calculateAngle(lm[24], rightShoulder, rightElbow);
            const avgAngle = (leftAngle + rightAngle) / 2;
            let feedback = '', isGoodForm = true, phase = 'down';
            if (avgAngle > 150) { phase = 'up'; feedback = '✅ Full extension! Lower back down.'; }
            else if (avgAngle < 80) { phase = 'down'; feedback = '🔄 Press upward — extend arms overhead.'; }
            else { phase = 'mid'; feedback = '↕️ Keep pressing — almost there!'; }
            return { feedback, isGoodForm, phase, angle: avgAngle };
        },
        repThreshold: { down: 80, up: 150 }
    },
    'deadlifts': {
        analyze: (lm) => {
            const leftShoulder = lm[11], leftHip = lm[23], leftKnee = lm[25];
            const hipAngle = calculateAngle(leftShoulder, leftHip, leftKnee);
            let feedback = '', isGoodForm = true, phase = 'up';
            if (hipAngle < 100) { phase = 'down'; feedback = '✅ Good depth — now drive hips forward.'; }
            else if (hipAngle > 165) { phase = 'up'; feedback = '🔄 Hinge at hips — push hips back.'; }
            else { phase = 'mid'; feedback = '↕️ Keep lowering with a flat back.'; }
            return { feedback, isGoodForm, phase, angle: hipAngle };
        },
        repThreshold: { down: 100, up: 165 }
    },
    'jumping_jacks': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftWrist = lm[15], leftHip = lm[23];
            const rightShoulder = lm[12], rightWrist = lm[16];
            // Measure wrist height relative to shoulder — arms up = wrists above shoulders
            const leftArmAngle = calculateAngle(leftHip, leftShoulder, leftWrist);
            const rightArmAngle = calculateAngle(lm[24], rightShoulder, rightWrist);
            const avgArmAngle = (leftArmAngle + rightArmAngle) / 2;
            let feedback = '', isGoodForm = true, phase = 'down';
            if (avgArmAngle > 140) { phase = 'up'; feedback = '✅ Arms up! Bring them back down.'; }
            else if (avgArmAngle < 60) { phase = 'down'; feedback = '🔄 Jump and raise arms overhead!'; }
            else { phase = 'mid'; feedback = '↕️ Keep going — arms all the way up!'; }
            return { feedback, isGoodForm, phase, angle: avgArmAngle };
        },
        repThreshold: { down: 60, up: 140 }
    },
    'high_knees': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
            const minKneeAngle = Math.min(leftKneeAngle, rightKneeAngle);
            let feedback = '', isGoodForm = true, phase = 'down';
            if (minKneeAngle < 80) { phase = 'up'; feedback = '✅ High knee! Switch legs!'; }
            else if (minKneeAngle > 150) { phase = 'down'; feedback = '🔄 Drive that knee up to hip height!'; }
            else { phase = 'mid'; feedback = '↕️ Higher! Knee should reach hip level.'; }
            return { feedback, isGoodForm, phase, angle: minKneeAngle };
        },
        repThreshold: { down: 150, up: 80 }
    },
    'mountain_climbers': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
            const minKneeAngle = Math.min(leftKneeAngle, rightKneeAngle);
            let feedback = '', isGoodForm = true, phase = 'down';
            if (minKneeAngle < 75) { phase = 'up'; feedback = '✅ Knee to chest! Keep hips level.'; }
            else if (minKneeAngle > 145) { phase = 'down'; feedback = '🔄 Drive knee forward toward chest!'; }
            else { phase = 'mid'; feedback = '↕️ Bring knee closer to chest.'; }
            return { feedback, isGoodForm, phase, angle: minKneeAngle };
        },
        repThreshold: { down: 145, up: 75 }
    },
    'burpees': {
        startPhase: 'up',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const hipAngle = calculateAngle(leftShoulder, leftHip, leftKnee);
            const kneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            let feedback = '', isGoodForm = true, phase = 'up';
            if (hipAngle < 100 && kneeAngle < 120) { phase = 'down'; feedback = '✅ In plank! Push up and jump!'; }
            else if (hipAngle > 160 && kneeAngle > 155) { phase = 'up'; feedback = '🔄 Drop into squat then kick back to plank!'; }
            else { phase = 'mid'; feedback = '↕️ Get to full plank position.'; }
            return { feedback, isGoodForm, phase, angle: hipAngle };
        },
        repThreshold: { down: 100, up: 160 }
    },
    'glute_bridges': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftHip = lm[23], leftKnee = lm[25];
            const hipAngle = calculateAngle(leftShoulder, leftHip, leftKnee);
            let feedback = '', isGoodForm = true, phase = 'down';
            if (hipAngle > 155) { phase = 'up'; feedback = '✅ Hips up! Squeeze your glutes hard.'; }
            else if (hipAngle < 100) { phase = 'down'; feedback = '🔄 Drive hips up by squeezing glutes!'; }
            else { phase = 'mid'; feedback = '↕️ Lift higher — full hip extension!'; }
            return { feedback, isGoodForm, phase, angle: hipAngle };
        },
        repThreshold: { down: 100, up: 155 }
    },
    'calf_raises': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27], leftFoot = lm[31];
            const ankleAngle = calculateAngle(leftKnee, leftAnkle, leftFoot);
            let feedback = '', isGoodForm = true, phase = 'down';
            if (ankleAngle < 100) { phase = 'up'; feedback = '✅ Up on your toes! Hold briefly.'; }
            else if (ankleAngle > 155) { phase = 'down'; feedback = '🔄 Rise up onto balls of your feet!'; }
            else { phase = 'mid'; feedback = '↕️ Rise higher on your toes.'; }
            return { feedback, isGoodForm, phase, angle: ankleAngle };
        },
        repThreshold: { down: 155, up: 100 }
    },
    'plank': {
        startPhase: 'active',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftHip = lm[23], leftAnkle = lm[27];
            const bodyAngle = calculateAngle(leftShoulder, leftHip, leftAnkle);
            const isGoodForm = bodyAngle > 155;
            let feedback = '';
            if (isGoodForm) { feedback = '✅ Perfect plank! Stay tight — squeeze core.'; }
            else if (bodyAngle < 130) { feedback = '⚠️ Hips too high — lower them to body level.'; }
            else { feedback = '⚠️ Keep body in a straight line — tighten core.'; }
            return { feedback, isGoodForm, phase: 'active', angle: bodyAngle };
        },
        repThreshold: { down: 130, up: 160 }  // not used for plank but needed
    },
    'wall_push_ups': {
        startPhase: 'up',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftElbow = lm[13], leftWrist = lm[15];
            const rightShoulder = lm[12], rightElbow = lm[14], rightWrist = lm[16];
            const leftAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
            const rightAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
            const avgAngle = (leftAngle + rightAngle) / 2;
            let feedback = '', isGoodForm = true, phase = 'up';
            if (avgAngle < 100) { phase = 'down'; feedback = '✅ Close to wall! Push back.'; }
            else if (avgAngle > 155) { phase = 'up'; feedback = '🔄 Lean in — bend elbows toward wall.'; }
            else { phase = 'mid'; feedback = '↕️ Keep going — elbows to 90°.'; }
            return { feedback, isGoodForm, phase, angle: avgAngle };
        },
        repThreshold: { down: 100, up: 155 }
    },
    'tricep_dips': {
        startPhase: 'up',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftElbow = lm[13], leftWrist = lm[15];
            const rightShoulder = lm[12], rightElbow = lm[14], rightWrist = lm[16];
            const leftAngle = calculateAngle(leftShoulder, leftElbow, leftWrist);
            const rightAngle = calculateAngle(rightShoulder, rightElbow, rightWrist);
            const avgAngle = (leftAngle + rightAngle) / 2;
            let feedback = '', isGoodForm = true, phase = 'up';
            if (avgAngle < 90) { phase = 'down'; feedback = '✅ Good depth! Push back up.'; }
            else if (avgAngle > 155) { phase = 'up'; feedback = '🔄 Lower by bending elbows to 90°.'; }
            else { phase = 'mid'; feedback = '↕️ Lower further — go to 90°.'; }
            return { feedback, isGoodForm, phase, angle: avgAngle };
        },
        repThreshold: { down: 90, up: 155 }
    },
    'march_in_place': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
            const minKneeAngle = Math.min(leftKneeAngle, rightKneeAngle);
            let feedback = '', isGoodForm = true, phase = 'down';
            if (minKneeAngle < 100) { phase = 'up'; feedback = '✅ Good knee lift! Keep marching.'; }
            else if (minKneeAngle > 155) { phase = 'down'; feedback = '🔄 Lift your knee to hip height!'; }
            else { phase = 'mid'; feedback = '↕️ A little higher with that knee!'; }
            return { feedback, isGoodForm, phase, angle: minKneeAngle };
        },
        repThreshold: { down: 155, up: 100 }
    },
    'arm_circles': {
        startPhase: 'up',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftElbow = lm[13], leftHip = lm[23];
            const rightShoulder = lm[12], rightElbow = lm[14];
            const leftAngle = calculateAngle(leftHip, leftShoulder, leftElbow);
            const rightAngle = calculateAngle(lm[24], rightShoulder, rightElbow);
            const avgAngle = (leftAngle + rightAngle) / 2;
            let feedback = '', isGoodForm = true, phase = 'up';
            if (avgAngle < 60) { phase = 'down'; feedback = '↩️ Arms going down — keep circling!'; }
            else if (avgAngle > 130) { phase = 'up'; feedback = '↗️ Arms up — keep the circle going!'; }
            else { phase = 'mid'; feedback = '🔄 Make smooth full arm circles.'; }
            return { feedback, isGoodForm, phase, angle: avgAngle };
        },
        repThreshold: { down: 60, up: 130 }
    },
    'step_touches': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
            const hipWidth = Math.abs(leftHip.x - rightHip.x);
            const ankleWidth = Math.abs(leftAnkle.x - rightAnkle.x);
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            let feedback = '', isGoodForm = true, phase = 'down';
            if (ankleWidth > hipWidth * 1.4) { phase = 'up'; feedback = '✅ Wide step! Bring feet together.'; }
            else if (ankleWidth < hipWidth * 0.6) { phase = 'down'; feedback = '🔄 Step out to the side!'; }
            else { phase = 'mid'; feedback = '↔️ Keep stepping side to side!'; }
            return { feedback, isGoodForm, phase, angle: leftKneeAngle };
        },
        repThreshold: { down: 0.6, up: 1.4 }  // ratio based — angle thresholds not used but needed
    },
    'jump_rope': {
        startPhase: 'down',
        analyze: (lm) => {
            const leftAnkle = lm[27], rightAnkle = lm[28];
            const leftKnee = lm[25], rightKnee = lm[26];
            const leftHip = lm[23], rightHip = lm[24];
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
            const avgKneeAngle = (leftKneeAngle + rightKneeAngle) / 2;
            let feedback = '', isGoodForm = true, phase = 'down';
            if (avgKneeAngle < 140) { phase = 'up'; feedback = '✅ Jump! Stay on balls of feet.'; }
            else if (avgKneeAngle > 165) { phase = 'down'; feedback = '🔄 Keep bouncing — small quick jumps!'; }
            else { phase = 'mid'; feedback = '↕️ Jump higher — keep the rhythm!'; }
            return { feedback, isGoodForm, phase, angle: avgKneeAngle };
        },
        repThreshold: { down: 165, up: 140 }
    },
    'jump_squats': {
        startPhase: 'up',
        analyze: (lm) => {
            const leftHip = lm[23], leftKnee = lm[25], leftAnkle = lm[27];
            const rightHip = lm[24], rightKnee = lm[26], rightAnkle = lm[28];
            const leftKneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
            const rightKneeAngle = calculateAngle(rightHip, rightKnee, rightAnkle);
            const avgKneeAngle = (leftKneeAngle + rightKneeAngle) / 2;
            let feedback = '', isGoodForm = true, phase = 'up';
            if (avgKneeAngle < 100) { phase = 'down'; feedback = '✅ Deep squat! Now EXPLODE upward!'; }
            else if (avgKneeAngle > 160) { phase = 'up'; feedback = '🔄 Land softly and squat down!'; }
            else { phase = 'mid'; feedback = '↕️ Go deeper into the squat.'; }
            return { feedback, isGoodForm, phase, angle: avgKneeAngle };
        },
        repThreshold: { down: 100, up: 160 }
    },
    'default': {
        startPhase: 'up',
        analyze: (lm) => {
            const leftShoulder = lm[11], leftHip = lm[23], leftKnee = lm[25];
            const postureAngle = calculateAngle(leftShoulder, leftHip, leftKnee);
            const isGoodForm = postureAngle > 150;
            return {
                feedback: isGoodForm ? '✅ Good posture! Keep moving.' : '⚠️ Watch your posture — keep back aligned.',
                isGoodForm, phase: 'active', angle: postureAngle
            };
        },
        repThreshold: { down: 100, up: 160 }
    }
};

const getAnalyzer = (exerciseName) => {
    if (!exerciseName) return EXERCISE_ANALYZERS['default'];
    const name = exerciseName.toLowerCase();
    if (name.includes('jump squat') || name.includes('jump_squat')) return EXERCISE_ANALYZERS['jump_squats'];
    if (name.includes('squat')) return EXERCISE_ANALYZERS['squats'];
    if (name.includes('wall push') || name.includes('wall_push')) return EXERCISE_ANALYZERS['wall_push_ups'];
    if (name.includes('push') || name.includes('pushup')) return EXERCISE_ANALYZERS['push-ups'];
    if (name.includes('lunge')) return EXERCISE_ANALYZERS['lunges'];
    if (name.includes('overhead') || name.includes('press')) return EXERCISE_ANALYZERS['overhead_press'];
    if (name.includes('deadlift')) return EXERCISE_ANALYZERS['deadlifts'];
    if (name.includes('jumping jack')) return EXERCISE_ANALYZERS['jumping_jacks'];
    if (name.includes('high knee')) return EXERCISE_ANALYZERS['high_knees'];
    if (name.includes('mountain')) return EXERCISE_ANALYZERS['mountain_climbers'];
    if (name.includes('burpee')) return EXERCISE_ANALYZERS['burpees'];
    if (name.includes('glute') || name.includes('bridge')) return EXERCISE_ANALYZERS['glute_bridges'];
    if (name.includes('calf')) return EXERCISE_ANALYZERS['calf_raises'];
    if (name.includes('plank')) return EXERCISE_ANALYZERS['plank'];
    if (name.includes('tricep') || name.includes('dip')) return EXERCISE_ANALYZERS['tricep_dips'];
    if (name.includes('march')) return EXERCISE_ANALYZERS['march_in_place'];
    if (name.includes('arm circle')) return EXERCISE_ANALYZERS['arm_circles'];
    if (name.includes('step touch')) return EXERCISE_ANALYZERS['step_touches'];
    if (name.includes('jump rope') || name.includes('rope')) return EXERCISE_ANALYZERS['jump_rope'];
    return EXERCISE_ANALYZERS['default'];
};

// ─── Main Component ───
const ExerciseSession = () => {
    const [searchParams] = useSearchParams();
    const day = parseInt(searchParams.get('day') || '1');
    const navigate = useNavigate();
    const { user } = useAuth();

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const prevPhaseRef = useRef('up');
    const repCountRef = useRef(0);
    const goodFormCountRef = useRef(0);
    const totalFrameCountRef = useRef(0);
    const totalSessionRepsRef = useRef(0);

    const [loading, setLoading] = useState(true);
    const [planLoading, setPlanLoading] = useState(true);
    const [currentDayPlan, setCurrentDayPlan] = useState(null);
    const [currentExIdx, setCurrentExIdx] = useState(0);
    const [feedback, setFeedback] = useState('🎯 Align your body in the frame');
    const [cameraError, setCameraError] = useState(null);
    const [startTime] = useState(Date.now());
    const [calories, setCalories] = useState(0);
    const [reps, setReps] = useState(0);
    const [accuracy, setAccuracy] = useState(0);
    const [sessionActive, setSessionActive] = useState(false);
    const [elapsedMin, setElapsedMin] = useState(0);
    // Set & rest tracking
    const [currentSet, setCurrentSet] = useState(1);
    const [completedSets, setCompletedSets] = useState(0);
    const [totalSessionReps, setTotalSessionReps] = useState(0);
    const [repCaloriesTotal, setRepCaloriesTotal] = useState(0);
    const [restActive, setRestActive] = useState(false);
    const [restCountdown, setRestCountdown] = useState(0);
    const [showDemo, setShowDemo] = useState(false);
    const [demoCountdown, setDemoCountdown] = useState(5);

    const currentExercise = currentDayPlan?.exercises?.[currentExIdx];
    const exerciseAnalyzer = getAnalyzer(currentExercise?.name);
    const targetSets = currentExercise?.sets || 3;

    // Fetch Plan
    useEffect(() => {
        const fetchUserPlan = async () => {
            if (user?.id) {
                try {
                    const response = await fetch(`http://localhost:5001/api/plan?userId=${user.id}`);
                    if (response.ok) {
                        const data = await response.json();
                        const dayData = data.schedule.find(d => d.day === day);
                        setCurrentDayPlan(dayData);
                    }
                } catch (err) { console.error("Error fetching plan:", err); }
                finally { setPlanLoading(false); }
            }
        };
        fetchUserPlan();
    }, [user, day]);

    // Timer: passive base (3 cal/min) + accumulated rep calories
    useEffect(() => {
        const interval = setInterval(() => {
            const minutes = (Date.now() - startTime) / 60000;
            setElapsedMin(Math.floor(minutes));
            setCalories(Math.floor(minutes * 3) + repCaloriesTotal);
        }, 1000);
        return () => clearInterval(interval);
    }, [startTime, repCaloriesTotal]);

    // Rest countdown timer
    useEffect(() => {
        if (!restActive || restCountdown <= 0) {
            if (restActive && restCountdown <= 0) setRestActive(false);
            return;
        }
        const t = setTimeout(() => setRestCountdown(c => c - 1), 1000);
        return () => clearTimeout(t);
    }, [restActive, restCountdown]);

    // Demo countdown timer — shows instructions before each exercise
    useEffect(() => {
        if (!showDemo || demoCountdown <= 0) {
            if (showDemo && demoCountdown <= 0) setShowDemo(false);
            return;
        }
        const t = setTimeout(() => setDemoCountdown(c => c - 1), 1000);
        return () => clearTimeout(t);
    }, [showDemo, demoCountdown]);

    // Show demo when exercise changes
    useEffect(() => {
        if (currentExercise) {
            const analyzer = getAnalyzer(currentExercise.name);
            prevPhaseRef.current = analyzer.startPhase || 'up';
            repCountRef.current = 0;
            setReps(0);
            setShowDemo(true);
            setDemoCountdown(5);
        }
    }, [currentExIdx, currentExercise?.name]);

    const handleComplete = async () => {
        if (user?.id) {
            try {
                const minutes = Math.ceil((Date.now() - startTime) / 60000);
                await updateStats({
                    userId: user.id,
                    calories,
                    minutes,
                    sets: completedSets,
                    reps: totalSessionReps,
                    dayNum: day,
                });
            } catch (error) { console.error('Error updating stats:', error); }
        }
        navigate('/workout');
    };

    const nextExercise = () => {
        if (currentDayPlan?.exercises && currentExIdx < currentDayPlan.exercises.length - 1) {
            const nextIdx = currentExIdx + 1;
            const nextEx = currentDayPlan.exercises[nextIdx];
            const nextAnalyzer = getAnalyzer(nextEx?.name);
            setCurrentExIdx(nextIdx);
            repCountRef.current = 0; setReps(0);
            goodFormCountRef.current = 0; totalFrameCountRef.current = 0;
            setAccuracy(0);
            prevPhaseRef.current = nextAnalyzer.startPhase || 'up';
            setCurrentSet(1); setRestActive(false);
        }
    };

    // Mark current set as done, accumulate calories, start rest, or advance exercise
    const handleCompleteSet = () => {
        const caloriesPerRep = currentExercise?.calories_per_rep || 0.5;
        const setRepCal = Math.round(reps * caloriesPerRep);
        setRepCaloriesTotal(prev => prev + setRepCal);
        setCompletedSets(prev => prev + 1);
        const newTotal = totalSessionRepsRef.current + reps;
        totalSessionRepsRef.current = newTotal;
        setTotalSessionReps(newTotal);

        if (currentSet < targetSets) {
            const restSecs = currentExercise?.rest_seconds || 60;
            setRestCountdown(restSecs);
            setRestActive(true);
            setCurrentSet(prev => prev + 1);
            repCountRef.current = 0; setReps(0);
        } else {
            // All sets done — move to next exercise automatically
            repCountRef.current = 0; setReps(0);
            setCurrentSet(1);
            if (currentDayPlan?.exercises && currentExIdx < currentDayPlan.exercises.length - 1) {
                setTimeout(() => nextExercise(), 400);
            }
        }
    };

    // MediaPipe Pose Detection
    useEffect(() => {
        let camera = null;
        let pose = null;

        const onResults = (results) => {
            if (!canvasRef.current || !videoRef.current) return;
            const canvasCtx = canvasRef.current.getContext('2d');
            const width = canvasRef.current.width;
            const height = canvasRef.current.height;

            canvasCtx.save();
            canvasCtx.clearRect(0, 0, width, height);
            // Mirror horizontally
            canvasCtx.translate(width, 0);
            canvasCtx.scale(-1, 1);
            canvasCtx.drawImage(results.image, 0, 0, width, height);

            if (results.poseLandmarks) {
                setSessionActive(true);

                // Mirror landmark x coords to match flipped video
                const mirroredLandmarks = results.poseLandmarks.map(lm => ({ ...lm, x: 1 - lm.x }));
                drawConnectors(canvasCtx, mirroredLandmarks, POSE_CONNECTIONS, { color: '#00FF00', lineWidth: 3 });
                drawLandmarks(canvasCtx, mirroredLandmarks, { color: '#FF0000', lineWidth: 1, radius: 4 });

                // Analyze current exercise
                const analyzer = getAnalyzer(currentExercise?.name);
                const analysis = analyzer.analyze(results.poseLandmarks);
                setFeedback(analysis.feedback);

                // Track accuracy
                totalFrameCountRef.current += 1;
                if (analysis.isGoodForm) goodFormCountRef.current += 1;
                setAccuracy(Math.round((goodFormCountRef.current / totalFrameCountRef.current) * 100));

                // Rep counting
                const threshold = analyzer.repThreshold;
                if (prevPhaseRef.current === 'up' && analysis.angle < threshold.down) {
                    prevPhaseRef.current = 'down';
                } else if (prevPhaseRef.current === 'down' && analysis.angle > threshold.up) {
                    prevPhaseRef.current = 'up';
                    repCountRef.current += 1;
                    setReps(repCountRef.current);
                }

            } else {
                setFeedback('⚠️ Cannot detect body. Step back and ensure full body is visible.');
                setSessionActive(false);
            }
            canvasCtx.restore();

            // Draw text AFTER restore so it is NOT mirrored
            if (results.poseLandmarks) {
                const analysis = getAnalyzer(currentExercise?.name).analyze(results.poseLandmarks);
                canvasCtx.font = 'bold 28px Arial';
                canvasCtx.fillStyle = analysis.isGoodForm ? '#00FF00' : '#FF4444';
                canvasCtx.fillText(`${Math.round(analysis.angle)}°`, 30, 50);
                canvasCtx.font = 'bold 24px Arial';
                canvasCtx.fillStyle = '#FFFFFF';
                canvasCtx.fillText(`Reps: ${repCountRef.current}`, 30, 85);
            }
        };

        const initMediaPipe = async () => {
            try {
                pose = new Pose({ locateFile: (file) => `/mediapipe/pose/${file}` });
                pose.setOptions({ modelComplexity: 1, smoothLandmarks: true, enableSegmentation: false, smoothSegmentation: false, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
                pose.onResults(onResults);
                if (videoRef.current) {
                    camera = new MediaPipeCamera(videoRef.current, {
                        onFrame: async () => { if (videoRef.current && pose) await pose.send({ image: videoRef.current }); },
                        width: 640, height: 480,
                    });
                    await camera.start();
                    setLoading(false);
                }
            } catch (err) {
                console.error('Error initializing MediaPipe:', err);
                const msg = err?.name === 'NotAllowedError' || err?.message?.includes('Permission')
                    ? 'Camera permission denied. Please allow camera access in your browser settings and reload.'
                    : err?.name === 'NotFoundError'
                    ? 'No camera found. Please connect a camera and reload.'
                    : `Failed to load pose detection model. Check your internet connection and reload. (${err?.message || err})`;
                setCameraError(msg);
                setLoading(false);
            }
        };

        initMediaPipe();
        return () => { if (camera) camera.stop(); if (pose) pose.close(); };
    }, [currentExIdx, currentDayPlan]);

    if (currentDayPlan?.isRestDay) {
        return (
            <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="h4" gutterBottom>🧘 Rest Day</Typography>
                <Typography color="text.secondary" sx={{ mb: 3 }}>Today is your rest and recovery day. Take it easy!</Typography>
                <Button variant="contained" onClick={() => navigate('/workout')}>Back to Plan</Button>
            </Box>
        );
    }

    return (
        <Box sx={{ p: 2, height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column' }}>
            <Button startIcon={<ArrowLeft />} onClick={() => navigate('/workout')} sx={{ mb: 1, alignSelf: 'flex-start' }}>
                Back to Plan
            </Button>

            <Box sx={{ display: 'flex', gap: 2, flexDirection: { xs: 'column', lg: 'row' }, flexGrow: 1 }}>
                {/* Camera Feed */}
                <Box sx={{ flex: 2 }}>
                    <Paper elevation={3} sx={{ position: 'relative', width: '100%', height: '100%', minHeight: '460px', bgcolor: 'black', borderRadius: 2, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {loading && (
                            <Box sx={{ position: 'absolute', zIndex: 2, textAlign: 'center', color: 'white' }}>
                                <CircularProgress color="inherit" />
                                <Typography sx={{ mt: 2 }}>Starting Camera & AI Model...</Typography>
                            </Box>
                        )}
                        {showDemo && (() => {
                            const demo = getDemoContent(currentExercise?.name);
                            return (
                                <Box sx={{ position: 'absolute', inset: 0, zIndex: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(10,20,40,0.95)', borderRadius: 2, p: 3 }}>
                                    <Typography variant="h5" sx={{ color: '#2A9D8F', fontWeight: 'bold', mb: 0.5 }}>How to do it</Typography>
                                    <Typography variant="h6" sx={{ color: 'white', fontWeight: 700, mb: 2 }}>{currentExercise?.name}</Typography>
                                    <Box sx={{ mb: 2, width: '100%', maxWidth: 380 }}>
                                        {demo.cues.map((cue, i) => (
                                            <Box key={i} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.2 }}>
                                                <Box sx={{ minWidth: 26, height: 26, borderRadius: '50%', bgcolor: '#2A9D8F', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                                    <Typography sx={{ color: 'white', fontSize: '0.8rem', fontWeight: 700 }}>{i + 1}</Typography>
                                                </Box>
                                                <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.95rem', lineHeight: 1.4 }}>{cue}</Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                    <Box sx={{ mt: 1, textAlign: 'center' }}>
                                        <Typography sx={{ fontSize: '3.5rem', fontWeight: 'bold', color: '#E9C46A', lineHeight: 1 }}>{demoCountdown}</Typography>
                                        <Typography sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.85rem', mt: 0.5 }}>Starting in... seconds</Typography>
                                    </Box>
                                    <Button variant="contained" sx={{ mt: 2, bgcolor: '#2A9D8F', '&:hover': { bgcolor: '#21867a' } }} onClick={() => setShowDemo(false)}>Start Now →</Button>
                                </Box>
                            );
                        })()}
                        {restActive && (
                            <Box sx={{ position: 'absolute', inset: 0, zIndex: 15, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(0,0,0,0.82)', borderRadius: 2 }}>
                                <Typography variant="h3" sx={{ color: 'white', fontWeight: 'bold', mb: 1 }}>💤 REST</Typography>
                                <Typography sx={{ fontSize: '5rem', fontWeight: 'bold', color: '#2A9D8F', lineHeight: 1 }}>{restCountdown}</Typography>
                                <Typography sx={{ color: 'rgba(255,255,255,0.8)', mt: 1, fontSize: '1.1rem' }}>seconds — get ready for Set {currentSet}</Typography>
                                <Button variant="contained" sx={{ mt: 3 }} onClick={() => setRestActive(false)}>Skip Rest</Button>
                            </Box>
                        )}
                        {cameraError && (
                            <Box sx={{ position: 'absolute', zIndex: 2, textAlign: 'center', p: 3 }}>
                                <Alert severity="error">{cameraError}</Alert>
                                <Button variant="contained" sx={{ mt: 2 }} onClick={() => window.location.reload()}>Retry</Button>
                            </Box>
                        )}
                        <video ref={videoRef} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover' }} />
                        <canvas ref={canvasRef} width={640} height={480} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover' }} />
                        {/* Feedback Bar */}
                        <Box sx={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', bgcolor: 'rgba(0,0,0,0.8)', color: 'white', px: 3, py: 1.5, borderRadius: 3, zIndex: 10, maxWidth: '90%', textAlign: 'center' }}>
                            <Typography variant="body1" fontWeight="600">{feedback}</Typography>
                        </Box>
                        <Box sx={{ position: 'absolute', top: 16, right: 16, zIndex: 10 }}>
                            <Chip label={sessionActive ? 'Tracking Active' : 'No Body Detected'} color={sessionActive ? 'success' : 'warning'} size="small" />
                        </Box>
                    </Paper>
                </Box>

                {/* Right Panel */}
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 280 }}>
                    {/* Current Exercise Info */}
                    <Paper elevation={3} sx={{ p: 2, borderRadius: 2 }}>
                        <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                            <PlayCircle size={16} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                            {currentDayPlan ? `Day ${currentDayPlan.day} — ${currentDayPlan.focus}` : 'Loading...'}
                        </Typography>
                        <Divider sx={{ my: 1 }} />
                        {currentExercise ? (
                            <Box>
                                <Typography variant="h6" fontWeight="bold" color="primary" gutterBottom>
                                    {currentExIdx + 1}. {currentExercise.name}
                                </Typography>
                                {currentExercise.image && (
                                    <CardMedia component="img" height="140" image={currentExercise.image} alt={currentExercise.name} sx={{ borderRadius: 1, mb: 1, objectFit: 'cover' }} />
                                )}
                                <Typography variant="body2" color="text.secondary" gutterBottom>{currentExercise.instructions || '3 sets of 12 reps'}</Typography>
                                <Typography variant="caption" color="text.secondary">🛠 Equipment: {currentExercise.equipment || 'Bodyweight'}</Typography>
                                <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
                                    {currentDayPlan?.exercises?.map((_, idx) => (
                                        <Chip key={idx} label={idx + 1} size="small" color={idx === currentExIdx ? 'primary' : 'default'} variant={idx === currentExIdx ? 'filled' : 'outlined'}
                                            onClick={() => { const a = getAnalyzer(currentDayPlan?.exercises?.[idx]?.name); setCurrentExIdx(idx); repCountRef.current = 0; setReps(0); goodFormCountRef.current = 0; totalFrameCountRef.current = 0; setAccuracy(0); prevPhaseRef.current = a.startPhase || 'up'; }}
                                            sx={{ cursor: 'pointer', minWidth: 32 }} />
                                    ))}
                                </Box>
                            </Box>
                        ) : (
                            <Typography color="text.secondary">Loading exercises...</Typography>
                        )}
                    </Paper>

                    {/* Live Stats */}
                    <Paper elevation={3} sx={{ p: 2, borderRadius: 2 }}>
                        <Typography variant="subtitle2" fontWeight="600" gutterBottom>📊 Live Stats</Typography>
                        {/* Set progress bar */}
                        <Box sx={{ mb: 1.5, p: 1.5, bgcolor: 'primary.main', color: 'white', borderRadius: 2, textAlign: 'center' }}>
                            <Typography variant="body2" sx={{ opacity: 0.85 }}>Current Set</Typography>
                            <Typography variant="h4" fontWeight="bold">{currentSet} / {targetSets}</Typography>
                            <LinearProgress
                                variant="determinate"
                                value={((currentSet - 1) / targetSets) * 100}
                                sx={{ mt: 0.5, height: 6, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.3)', '& .MuiLinearProgress-bar': { bgcolor: 'white' } }}
                            />
                        </Box>
                        <Grid container spacing={1.5}>
                            <Grid item xs={6}>
                                <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 2, textAlign: 'center' }}>
                                    <Target size={20} color="#2A9D8F" />
                                    <Typography variant="h5" fontWeight="bold" color="primary">{reps}</Typography>
                                    <Typography variant="caption" color="text.secondary">Reps (set)</Typography>
                                </Box>
                            </Grid>
                            <Grid item xs={6}>
                                <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 2, textAlign: 'center' }}>
                                    <Zap size={20} color="#E9C46A" />
                                    <Typography variant="h5" fontWeight="bold" sx={{ color: '#E9C46A' }}>{accuracy}%</Typography>
                                    <Typography variant="caption" color="text.secondary">Form</Typography>
                                </Box>
                            </Grid>
                            <Grid item xs={6}>
                                <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 2, textAlign: 'center' }}>
                                    <Clock size={20} color="#264653" />
                                    <Typography variant="h5" fontWeight="bold">{elapsedMin}</Typography>
                                    <Typography variant="caption" color="text.secondary">Minutes</Typography>
                                </Box>
                            </Grid>
                            <Grid item xs={6}>
                                <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 2, textAlign: 'center' }}>
                                    <Flame size={20} color="#E76F51" />
                                    <Typography variant="h5" fontWeight="bold" sx={{ color: '#E76F51' }}>{calories}</Typography>
                                    <Typography variant="caption" color="text.secondary">Calories</Typography>
                                </Box>
                            </Grid>
                        </Grid>
                    </Paper>

                    {/* Actions */}
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 'auto' }}>
                        <Button
                            variant="contained"
                            size="large"
                            onClick={handleCompleteSet}
                            disabled={restActive}
                            fullWidth
                            sx={{ bgcolor: restActive ? '#888' : '#2A9D8F', '&:hover': { bgcolor: '#21867a' }, fontWeight: 700 }}
                        >
                            {restActive ? `⏳ Rest — ${restCountdown}s until Set ${currentSet}` : `✅ Complete Set ${currentSet} of ${targetSets}`}
                        </Button>
                        {currentDayPlan?.exercises && currentExIdx < currentDayPlan.exercises.length - 1 && (
                            <Button variant="outlined" size="medium" onClick={nextExercise} fullWidth>Skip to Next Exercise →</Button>
                        )}
                        <Button variant="contained" color="success" size="large" onClick={handleComplete} startIcon={<CheckCircle />} fullWidth>Finish Workout</Button>
                        <Button variant="outlined" color="error" size="small" onClick={() => window.location.reload()} startIcon={<RefreshCw size={16} />} fullWidth>Reset Camera</Button>
                    </Box>
                </Box>
            </Box>
        </Box>
    );
};

export default ExerciseSession;
