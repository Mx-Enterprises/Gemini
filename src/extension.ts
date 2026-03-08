import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "gemini-studio-code" is now active!');

	const disposable = vscode.commands.registerCommand('gemini-studio-code.helloWorld', () => {
		vscode.window.showInformationMessage('Hello World from Gemini Studio Code!');
	});

	context.subscriptions.push(disposable);
}

export function deactivate() {}
