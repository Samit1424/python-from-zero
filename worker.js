// Python in a separate thread: the page can kill it if a loop never ends.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";
const RUNNER = String.raw`
import contextlib, io, traceback
def play(src, answers):
    """Run src. Each input() takes the next answer and shows it after the question, like a terminal does."""
    buf, left, err = io.StringIO(), list(answers), ""
    def ask(prompt=""):
        print(prompt, end="")
        if not left:
            raise EOFError("Your program asks one more question, but there is no answer left in the box under your code.")
        print(left[0])
        return left.pop(0)
    ns = {"__name__": "__main__", "input": ask}
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        try:
            exec(compile(src, "your_code.py", "exec"), ns)
        except SyntaxError:
            err = "".join(traceback.format_exc(limit=0))
        except BaseException as e:
            tb = e.__traceback__.tb_next
            err = "".join(traceback.format_exception(type(e), e, tb))
    return buf.getvalue(), err, ns
def run_exercise(src, check, answers=()):
    out, err, ns = play(src, answers)
    if err:
        return [out, err, False, ""]
    if not check:
        return [out, "", False, ""]
    try:
        exec(check, {"out": out, "ns": ns, "src": src, "again": lambda *a: play(src, a)[0]})
        return [out, "", True, ""]
    except AssertionError as e:
        return [out, "", False, str(e)]
    except Exception:
        return [out, "", False, "Something the exercise needs is missing. Read the task again and compare it with your code."]
`;
const ready = import(PYODIDE).then(m => m.loadPyodide()).then(py => { py.runPython(RUNNER); postMessage({ ready: true }); return py; })
  .catch(e => postMessage({ failed: String(e) }));
onmessage = async ({ data }) => {
  const py = await ready;
  if (!py) return;
  try { await py.loadPackagesFromImports(data.src); } catch { /* the import error in the output explains it */ }
  postMessage({ started: data.id });
  const f = py.globals.get("run_exercise"), r = f(data.src, data.check, data.answers || []);
  const [out, err, ok, msg] = r.toJs(); r.destroy(); f.destroy();
  postMessage({ id: data.id, out, err, ok, msg });
};
