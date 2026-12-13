@echo off
rem Render acts 1-3 one after another at low priority (finished frames are skipped, so this resumes).
set B="C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
set D=%~dp0.
%B% -b --python %D%\act1_shallows.py -- %D%\act1 all > %D%\render_act1.log 2>&1
%B% -b --python %D%\act2_moon.py -- %D%\act2 all > %D%\render_act2.log 2>&1
%B% -b --python %D%\act3_heist.py -- %D%\act3 all > %D%\render_act3.log 2>&1
echo done > %D%\render_done.txt
